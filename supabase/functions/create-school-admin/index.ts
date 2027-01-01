import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: { ...cors, "Content-Type": "application/json" } });
  try {
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!token) throw new Error("Login session missing. Please login again.");
    const adminClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await adminClient.auth.getUser(token);
    if (authError || !authData.user) throw new Error("Invalid or expired login session.");
    const { data: platformAdmin, error: platformError } = await adminClient.from("platform_admins").select("role,status").eq("user_id", authData.user.id).maybeSingle();
    if (platformError) throw new Error("Could not verify platform administrator.");
    if (!platformAdmin || platformAdmin.role !== "super_admin" || platformAdmin.status !== "active") return new Response(JSON.stringify({ error: "Only an active Super Admin can create school admins." }), { status: 403, headers: { ...cors, "Content-Type": "application/json" } });
    const body = await req.json();
    const schoolId = String(body.school_id || "");
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const fullName = String(body.full_name || "").trim();
    if (!schoolId || !email || !password || !fullName) throw new Error("School, name, email and temporary password are required.");
    if (password.length < 10) throw new Error("Temporary password must be at least 10 characters.");
    const { data: school, error: schoolError } = await adminClient.from("schools").select("id,school_name").eq("id", schoolId).maybeSingle();
    if (schoolError || !school) throw new Error("Selected school was not found.");
    const { data: created, error: createError } = await adminClient.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: fullName } });
    if (createError || !created.user) throw new Error(createError?.message || "Could not create Auth user.");
    const { error: membershipError } = await adminClient.from("school_users").insert({ school_id: schoolId, user_id: created.user.id, role: "school_admin", status: "active" });
    if (membershipError) {
      await adminClient.auth.admin.deleteUser(created.user.id);
      throw new Error("Admin account rolled back because school membership failed: " + membershipError.message);
    }
    return new Response(JSON.stringify({ success: true, school_name: school.school_name, admin_email: email, message: "School Admin created successfully." }), { status: 200, headers: { ...cors, "Content-Type": "application/json" } });
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unexpected server error" }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
  }
});