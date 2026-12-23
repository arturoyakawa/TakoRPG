CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT NOT NULL UNIQUE
);

CREATE TABLE public.characters (
	id UUID PRIMARY KEY,
	player_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
	information JSONB NOT NULL
);

CREATE TABLE public.campaigns (
	id UUID PRIMARY KEY,
	campaign_name TEXT NOT NULL
);

CREATE TABLE public.campaign_members (
    campaign_id UUID REFERENCES public.campaigns(id) ON DELETE CASCADE,
    member_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
	role TEXT NOT NULL DEFAULT 'Player'
        CHECK (role IN ('Player', 'GM', 'Spectator')),
    PRIMARY KEY (campaign_id, member_id)
);

CREATE TABLE public.campaign_characters (
    campaign_id UUID REFERENCES public.campaigns(id) ON DELETE CASCADE,
    character_id UUID REFERENCES public.characters(id) ON DELETE CASCADE,
    PRIMARY KEY (campaign_id, character_id)
);