CREATE TABLE IF NOT EXISTS mask_revision_snapshot (
    mask_id uuid PRIMARY KEY REFERENCES segmentation_mask(mask_id) ON DELETE CASCADE,
    gzip_data bytea NOT NULL,
    dimensions integer[] NOT NULL CHECK (array_length(dimensions, 1) = 3),
    voxel_spacing_mm double precision[] NOT NULL CHECK (array_length(voxel_spacing_mm, 1) = 3),
    revision_reason text NOT NULL CHECK (length(btrim(revision_reason)) > 0),
    tool varchar(20) NOT NULL CHECK (tool IN ('Brush', 'Eraser', 'Thresh')),
    content_sha256 varchar(64) NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
