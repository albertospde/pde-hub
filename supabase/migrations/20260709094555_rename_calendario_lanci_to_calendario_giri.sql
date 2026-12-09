ALTER TABLE calendario_lanci RENAME TO calendario_giri;
NOTIFY pgrst, 'reload schema';
