-- Add AI-generated display description column
ALTER TABLE artworks ADD COLUMN IF NOT EXISTS display_description TEXT;
