import { useEffect, useRef, useMemo, Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Text, Float, Image as DreiImage } from '@react-three/drei';
import * as THREE from 'three';
import type { Artwork } from '@/types';
import { getArtworkCaption } from '@/utils/artwork';

interface FloatingArtworkProps {
  artwork: Artwork;
  index: number;
}

function FloatingArtwork({ artwork, index }: FloatingArtworkProps) {
  const groupRef = useRef<THREE.Group>(null);
  const time = useRef(Math.random() * 100);

  const position = useMemo(() => {
    const cols = 5;
    const row = Math.floor(index / cols);
    const col = index % cols;
    return new THREE.Vector3(
      (col - cols / 2) * 5 + (artwork.position_x || 0),
      (row * -3.5) + 2 + (artwork.position_y || 0),
      (artwork.position_z || 0) - 2
    );
  }, [index, artwork]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    time.current += delta;

    groupRef.current.position.y = position.y + Math.sin(time.current * 0.3 + index) * 0.3;
    groupRef.current.rotation.y = Math.sin(time.current * 0.2 + index * 0.5) * 0.05;
    groupRef.current.rotation.x = Math.cos(time.current * 0.15 + index) * 0.03;
  });

  const scale = artwork.scale || 1;

  return (
    <Float speed={1.5} rotationIntensity={0.1} floatIntensity={0.5}>
      <group ref={groupRef} position={position}>
        <mesh position={[0, 0, -0.05]}>
          <planeGeometry args={[3.2 * scale, 3.2 * scale]} />
          <meshBasicMaterial color="#4a0080" transparent opacity={0.3} />
        </mesh>

        {artwork.image_url && (
          <DreiImage
            url={artwork.image_url}
            scale={[3 * scale, 3 * scale]}
            transparent
            opacity={0.95}
          />
        )}

        <mesh position={[0, 0, 0.01]}>
          <planeGeometry args={[3.1 * scale, 3.1 * scale]} />
          <meshBasicMaterial
            color="#9333ea"
            transparent
            opacity={0.08}
            side={THREE.DoubleSide}
          />
        </mesh>

        <Text
          position={[0, -1.8 * scale, 0.1]}
          fontSize={0.18 * scale}
          color="#e9d5ff"
          anchorX="center"
          anchorY="top"
          maxWidth={2.8 * scale}
        >
          {artwork.user_name}
        </Text>

        <Text
          position={[0, -2.1 * scale, 0.1]}
          fontSize={0.08 * scale}
          color="#a855f7"
          anchorX="center"
          anchorY="top"
          maxWidth={2.8 * scale}
        >
          {(() => {
            const caption = getArtworkCaption(artwork);
            return caption.length > 80 ? caption.slice(0, 80) + '...' : caption;
          })()}
        </Text>
      </group>
    </Float>
  );
}

function CameraRig() {
  const { camera } = useThree();
  const time = useRef(0);

  useFrame((_, delta) => {
    time.current += delta;
    camera.position.x = Math.sin(time.current * 0.05) * 2;
    camera.position.y = Math.cos(time.current * 0.03) * 1;
    camera.lookAt(0, 0, 0);
  });

  return null;
}

function AmbientParticles() {
  const ref = useRef<THREE.Points>(null);
  const count = 500;

  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 50;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 30;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 20;
    }
    return pos;
  }, []);

  useFrame((state) => {
    if (!ref.current) return;
    ref.current.rotation.y = state.clock.elapsedTime * 0.01;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.04} color="#9333ea" transparent opacity={0.4} sizeAttenuation blending={THREE.AdditiveBlending} depthWrite={false} />
    </points>
  );
}

interface DisplaySceneProps {
  artworks: Artwork[];
}

function DisplayScene({ artworks }: DisplaySceneProps) {
  return (
    <>
      <ambientLight intensity={0.15} />
      <pointLight position={[10, 10, 10]} intensity={0.3} color="#9333ea" />
      <pointLight position={[-10, -5, 5]} intensity={0.2} color="#6366f1" />
      <AmbientParticles />
      <CameraRig />

      {artworks.map((artwork, i) => (
        <FloatingArtwork key={artwork.id} artwork={artwork} index={i} />
      ))}
    </>
  );
}

export default function DisplayScene3D({ artworks }: DisplaySceneProps) {
  return (
    <Canvas
      camera={{ position: [0, 0, 12], fov: 50 }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ background: 'transparent' }}
    >
      <Suspense fallback={null}>
        <DisplayScene artworks={artworks} />
      </Suspense>
    </Canvas>
  );
}
