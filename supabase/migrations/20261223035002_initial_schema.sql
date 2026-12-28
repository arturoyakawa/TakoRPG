--datamodel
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

-- rls
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.characters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_characters ENABLE ROW LEVEL SECURITY;

-- rulerulerulerulerulerule
CREATE POLICY "Members can view campaigns"
ON public.campaigns
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.campaign_members
        WHERE campaign_members.campaign_id = campaigns.id
        AND campaign_members.member_id = auth.uid()
    )
);

CREATE POLICY "GMs can update campaign characters"
ON public.characters
FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.campaign_characters cc
        JOIN public.campaign_members cm ON cc.campaign_id = cm.campaign_id
        WHERE cc.character_id = characters.id
        AND cm.member_id = auth.uid()
        AND cm.role = 'GM'
    )
);


CREATE POLICY "Membros da campanha podem ver fichas da mesa"
ON public.characters
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.campaign_characters characters
        JOIN public.campaign_members members ON characters.campaign_id = members.campaign_id
        WHERE 
    )
);