CREATE TABLE IF NOT EXISTS p_82e7e719_time_displays (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  timezone text NOT NULL DEFAULT 'America/New_York',
  format text NOT NULL DEFAULT '12-hour' CHECK (format IN ('12-hour', '24-hour')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  display_seconds boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE p_82e7e719_time_displays ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access" ON p_82e7e719_time_displays 
FOR ALL USING (true) WITH CHECK (true);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_p_82e7e719_time_displays_updated_at
    BEFORE UPDATE ON p_82e7e719_time_displays
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();