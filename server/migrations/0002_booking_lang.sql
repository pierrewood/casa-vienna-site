-- Lingua dell'ospite (it/en), usata per le email di conferma
ALTER TABLE bookings ADD COLUMN lang TEXT NOT NULL DEFAULT 'it';
