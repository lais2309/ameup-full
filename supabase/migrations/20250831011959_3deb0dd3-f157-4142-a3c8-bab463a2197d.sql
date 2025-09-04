-- Create analytics_events table for comprehensive tracking
CREATE TABLE public.analytics_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_type TEXT NOT NULL,
  event_data JSONB NOT NULL DEFAULT '{}',
  user_id UUID REFERENCES auth.users(id),
  session_id TEXT,
  page_url TEXT,
  referrer TEXT,
  user_agent TEXT,
  device_type TEXT CHECK (device_type IN ('mobile', 'tablet', 'desktop')),
  ip_address INET,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create indexes for better query performance
CREATE INDEX idx_analytics_events_event_type ON public.analytics_events (event_type);
CREATE INDEX idx_analytics_events_user_id ON public.analytics_events (user_id);
CREATE INDEX idx_analytics_events_session_id ON public.analytics_events (session_id);
CREATE INDEX idx_analytics_events_created_at ON public.analytics_events (created_at DESC);
CREATE INDEX idx_analytics_events_page_url ON public.analytics_events (page_url);

-- Create composite indexes for common queries
CREATE INDEX idx_analytics_events_type_date ON public.analytics_events (event_type, created_at DESC);
CREATE INDEX idx_analytics_events_user_date ON public.analytics_events (user_id, created_at DESC) WHERE user_id IS NOT NULL;

-- Enable Row Level Security
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Anyone can insert analytics events" 
ON public.analytics_events 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Users can view their own analytics events" 
ON public.analytics_events 
FOR SELECT 
USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Admins can view all analytics events" 
ON public.analytics_events 
FOR SELECT 
USING (is_admin());

-- Create trigger for updated_at
CREATE TRIGGER update_analytics_events_updated_at
BEFORE UPDATE ON public.analytics_events
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create function for analytics calculations
CREATE OR REPLACE FUNCTION public.get_analytics_summary(
  start_date TIMESTAMP WITH TIME ZONE DEFAULT now() - interval '30 days',
  end_date TIMESTAMP WITH TIME ZONE DEFAULT now()
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  result JSONB;
BEGIN
  -- Check if user is admin
  IF NOT is_admin() THEN
    RAISE EXCEPTION 'Access denied: only admins can view analytics summary';
  END IF;

  SELECT jsonb_build_object(
    'total_events', COUNT(*),
    'unique_users', COUNT(DISTINCT user_id),
    'unique_sessions', COUNT(DISTINCT session_id),
    'page_views', COUNT(*) FILTER (WHERE event_type = 'page_view'),
    'conversions', COUNT(*) FILTER (WHERE event_type = 'conversion'),
    'user_actions', COUNT(*) FILTER (WHERE event_type = 'user_action'),
    'errors', COUNT(*) FILTER (WHERE event_type = 'error'),
    'device_breakdown', (
      SELECT jsonb_agg(
        jsonb_build_object(
          'device_type', device_type,
          'count', count,
          'percentage', ROUND((count * 100.0 / total_count), 2)
        )
      )
      FROM (
        SELECT 
          COALESCE(device_type, 'unknown') as device_type,
          COUNT(*) as count,
          (SELECT COUNT(*) FROM public.analytics_events 
           WHERE created_at BETWEEN start_date AND end_date) as total_count
        FROM public.analytics_events
        WHERE created_at BETWEEN start_date AND end_date
        GROUP BY device_type
      ) device_stats
    ),
    'top_pages', (
      SELECT jsonb_agg(
        jsonb_build_object(
          'page', page_url,
          'views', views
        )
      )
      FROM (
        SELECT 
          page_url,
          COUNT(*) as views
        FROM public.analytics_events
        WHERE event_type = 'page_view' 
          AND created_at BETWEEN start_date AND end_date
          AND page_url IS NOT NULL
        GROUP BY page_url
        ORDER BY views DESC
        LIMIT 10
      ) page_stats
    ),
    'daily_stats', (
      SELECT jsonb_agg(
        jsonb_build_object(
          'date', date,
          'events', events,
          'unique_users', unique_users,
          'page_views', page_views
        )
        ORDER BY date
      )
      FROM (
        SELECT 
          DATE(created_at) as date,
          COUNT(*) as events,
          COUNT(DISTINCT user_id) as unique_users,
          COUNT(*) FILTER (WHERE event_type = 'page_view') as page_views
        FROM public.analytics_events
        WHERE created_at BETWEEN start_date AND end_date
        GROUP BY DATE(created_at)
        ORDER BY date DESC
        LIMIT 30
      ) daily_stats
    )
  ) INTO result
  FROM public.analytics_events
  WHERE created_at BETWEEN start_date AND end_date;

  RETURN COALESCE(result, '{}'::jsonb);
END;
$$;