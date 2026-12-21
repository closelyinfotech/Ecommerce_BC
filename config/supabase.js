
require("dotenv").config();

const { createClient } = require("@supabase/supabase-js");

const supabaseUrl = process.env.SUPABASE_URL?.trim();

const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Supabase environment variables are missing");
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

const testSupabaseConnection = async () => {
  try {
    const { error } = await supabase
      .from("tbl_userlogindetails")
      .select("user_sk")
      .limit(1);

    if (error) {
      console.error("Supabase query error:", error.message);
      return false;
    }

    console.log("Supabase connected successfully");
    return true;
  } catch (error) {
    console.error("Supabase connection failed:", error.message);
    return false;
  }
};

module.exports = {
  supabase,
  testSupabaseConnection,
};
