-- Add 'chiller' as a valid location type
-- Update the check constraint or allow it in the application layer

-- Note: Since type is just a text field with default, we don't need to alter the table
-- The application will handle the validation. But we can add a comment for clarity.

comment on column locations.type is 'Location type: mini-warehouse, shelf, or chiller';

