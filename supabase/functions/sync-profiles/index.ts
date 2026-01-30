import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Use service role to access auth.users
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Fetch all users from auth.users
    const { data: authUsers, error: authError } = await supabaseAdmin.auth.admin.listUsers();

    if (authError) {
      throw authError;
    }

    // Fetch existing profiles
    const { data: existingProfiles, error: profilesError } = await supabaseAdmin
      .from("profiles")
      .select("user_id");

    if (profilesError) {
      throw profilesError;
    }

    const existingUserIds = new Set(existingProfiles?.map(p => p.user_id) || []);

    // Find users without profiles
    const usersWithoutProfiles = authUsers.users.filter(
      (user) => !existingUserIds.has(user.id)
    );

    if (usersWithoutProfiles.length === 0) {
      return new Response(
        JSON.stringify({ 
          message: "All users already have profiles", 
          synced: 0,
          total: authUsers.users.length 
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create profiles for users without one
    const profilesToCreate = usersWithoutProfiles.map((user) => ({
      user_id: user.id,
      email: user.email,
      name: user.user_metadata?.name || user.user_metadata?.full_name || null,
      phone: user.user_metadata?.phone || user.phone || null,
    }));

    const { data: createdProfiles, error: insertError } = await supabaseAdmin
      .from("profiles")
      .insert(profilesToCreate)
      .select();

    if (insertError) {
      throw insertError;
    }

    return new Response(
      JSON.stringify({
        message: "Profiles synced successfully",
        synced: createdProfiles?.length || 0,
        total: authUsers.users.length,
        details: profilesToCreate.map(p => p.email),
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Sync error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
