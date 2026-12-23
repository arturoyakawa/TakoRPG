import { supabase } from "./supabase";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";

export async function SignUp(email: string, password: string)
{
    const { data, error } = await supabase.auth.signUp({
        email,
        password
    });

    if (error)
        throw error;

    return data;
}

export async function SignIn(email: string, password: string)
{
    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
    });

    if (error)
        throw error;

    return data;
}

export async function SignOut()
{
    const { error } = await supabase.auth.signOut()

    if (error)
        throw error;
}

export async function GetSession()
{
    const { data, error } = await supabase.auth.getSession();

    if (error)
        throw error;

    return data.session;
}

export function OnAuthStateChange(callback: (event: AuthChangeEvent, session: Session | null) => void)
{
    return supabase.auth.onAuthStateChange(callback);
}