import { supabase } from "./supabase";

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