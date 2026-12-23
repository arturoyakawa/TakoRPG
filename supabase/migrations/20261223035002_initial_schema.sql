CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT NOT NULL UNIQUE
);

CREATE TABLE public.campaigns (
	id UUID PRIMARY KEY,
	gm_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
	campaign_name TEXT NOT NULL
);

CREATE TABLE public.player_campaigns (
	campaign_id UUID REFERENCES public.campaigns(id) ON DELETE CASCADE,
	player_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
	PRIMARY KEY (campaign_id, player_id)
);

CREATE TABLE public.characters (
	id UUID PRIMARY KEY,
	player_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
	information JSONB NOT NULL
);git st