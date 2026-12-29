-- Migration: Allow NULL for optional/deferred student profile details
-- Instructions: Run this in the Supabase SQL Editor before importing name + roll-only student sheets.

ALTER TABLE public.students
  ALTER COLUMN gender DROP NOT NULL,
  ALTER COLUMN category DROP NOT NULL,
  ALTER COLUMN branch DROP NOT NULL,
  ALTER COLUMN student_mobile DROP NOT NULL,
  ALTER COLUMN father_mobile DROP NOT NULL,
  ALTER COLUMN mother_mobile DROP NOT NULL;
