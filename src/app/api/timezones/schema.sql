CREATE TABLE IF NOT EXISTS p_82e7e719_timezones (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name varchar(255) NOT NULL,
  timezone_code varchar(10) NOT NULL,
  offset_hours integer NOT NULL DEFAULT 0,
  region varchar(255) NOT NULL,
  status varchar(50) DEFAULT 'active',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE p_82e7e719_timezones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access" ON p_82e7e719_timezones FOR ALL USING (true) WITH CHECK (true);

-- Insert some default USA timezones
INSERT INTO p_82e7e719_timezones (name, timezone_code, offset_hours, region, status, is_active) VALUES
('Eastern Standard Time', 'EST', -5, 'USA East Coast', 'active', true),
('Central Standard Time', 'CST', -6, 'USA Central', 'active', true),
('Mountain Standard Time', 'MST', -7, 'USA Mountain', 'active', true),
('Pacific Standard Time', 'PST', -8, 'USA West Coast', 'active', true),
('Alaska Standard Time', 'AKST', -9, 'USA Alaska', 'active', true),
('Hawaii Standard Time', 'HST', -10, 'USA Hawaii', 'active', true)
ON CONFLICT DO NOTHING;