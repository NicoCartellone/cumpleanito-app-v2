import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface PushSubscription {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  user_id: string;
  timezone: string;
}

interface BirthdayPerson {
  id: string;
  name: string;
  birth_day: number;
  birth_month: number;
  birth_year: number | null;
  emoji: string | null;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const vapidPublicKey = Deno.env.get("VAPID_PUBLIC_KEY")!;
    const vapidPrivateKey = Deno.env.get("VAPID_PRIVATE_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Configure web-push
    webpush.setVapidDetails(
      "mailto:hola@cumpleanito.app",
      vapidPublicKey,
      vapidPrivateKey
    );

    // Get all active subscriptions with user timezone
    const { data: subscriptions, error: subError } = await supabase
      .from("push_subscriptions")
      .select(`
        id,
        endpoint,
        p256dh,
        auth,
        user_id,
        profiles!inner(timezone)
      `)
      .eq("active", true);

    if (subError) throw subError;

    // Group subscriptions by user
    const userSubs = new Map<string, PushSubscription[]>();
    for (const sub of subscriptions || []) {
      const userId = sub.user_id;
      if (!userSubs.has(userId)) userSubs.set(userId, []);
      userSubs.get(userId)!.push({
        id: sub.id,
        endpoint: sub.endpoint,
        p256dh: sub.p256dh,
        auth: sub.auth,
        user_id: sub.user_id,
        timezone: sub.profiles.timezone,
      });
    }

    let totalSent = 0;
    let totalFailed = 0;
    let totalDeleted = 0;

    // Process each user
    for (const [userId, subs] of userSubs) {
      const timezone = subs[0].timezone;
      const nowInTZ = new Date(new Date().toLocaleString("en-US", { timeZone: timezone }));
      const today = new Date(nowInTZ.getFullYear(), nowInTZ.getMonth(), nowInTZ.getDate());

      // Get user's notification preferences
      const { data: prefs } = await supabase
        .from("notification_preferences")
        .select("days_before")
        .eq("user_id", userId)
        .single();

      const daysBefore = prefs?.days_before || [7, 1, 0];

      // Get all people for this user
      const { data: people, error: peopleError } = await supabase
        .from("people")
        .select("id, name, birth_day, birth_month, birth_year, emoji")
        .eq("user_id", userId);

      if (peopleError) throw peopleError;

      // Find matching birthdays
      const notifications: { title: string; body: string; url: string }[] = [];

      for (const person of people || []) {
        const birthDateThisYear = new Date(today.getFullYear(), person.birth_month - 1, person.birth_day);
        const diffDays = Math.ceil((birthDateThisYear.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

        // Handle year rollover (birthdays in January when today is December)
        let actualDiff = diffDays;
        if (diffDays < -30) { // e.g., Dec 20 -> Jan 5
          const birthDateNextYear = new Date(today.getFullYear() + 1, person.birth_month - 1, person.birth_day);
          actualDiff = Math.ceil((birthDateNextYear.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        }

        if (daysBefore.includes(actualDiff)) {
          const age = person.birth_year ? today.getFullYear() - person.birth_year : null;
          const ageStr = age !== null ? ` (${age} años)` : "";
          const emoji = person.emoji || "🎂";

          if (actualDiff === 0) {
            notifications.push({
              title: `${emoji} ¡Hoy cumple ${person.name}!${ageStr}`,
              body: "No te olvides de saludar 🎉",
              url: `/people/${person.id}`,
            });
          } else if (actualDiff === 1) {
            notifications.push({
              title: `${emoji} Mañana cumple ${person.name}${ageStr}`,
              body: "Prepara el saludo 🎁",
              url: `/people/${person.id}`,
            });
          } else {
            notifications.push({
              title: `${emoji} ${person.name} cumple en ${actualDiff} días${ageStr}`,
              body: `El ${person.birth_day}/${person.birth_month}`,
              url: `/people/${person.id}`,
            });
          }
        }
      }

      if (notifications.length === 0) continue;

      // Group into single notification if multiple (max 1 for today, 1 for upcoming)
      const todayNotifs = notifications.filter(n => n.body.includes("Hoy") || n.body.includes("olvides"));
      const upcomingNotifs = notifications.filter(n => !n.body.includes("Hoy") && !n.body.includes("olvides"));

      const payloads: { title: string; body: string; url: string }[] = [];

      if (todayNotifs.length > 0) {
        if (todayNotifs.length === 1) {
          payloads.push(todayNotifs[0]);
        } else {
          payloads.push({
            title: `🎂 ${todayNotifs.length} cumpleaños hoy`,
            body: todayNotifs.map(n => n.title.replace(/^🎂\s*/, "")).join(", "),
            url: "/",
          });
        }
      }

      if (upcomingNotifs.length > 0) {
        // Only show the nearest upcoming
        const nearest = upcomingNotifs.sort((a, b) => {
          const daysA = parseInt(a.body.match(/\d+/)?.[0] || "99");
          const daysB = parseInt(b.body.match(/\d+/)?.[0] || "99");
          return daysA - daysB;
        })[0];
        payloads.push(nearest);
      }

      // Send to all user's devices
      for (const sub of subs) {
        const pushSub = {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        };

        for (const payload of payloads) {
          try {
            await webpush.sendNotification(pushSub, JSON.stringify(payload), {
              TTL: 86400,
              urgency: "normal",
            });
            totalSent++;
          } catch (err: any) {
            if (err.statusCode === 404 || err.statusCode === 410) {
              // Subscription expired - mark inactive
              await supabase
                .from("push_subscriptions")
                .update({ active: false, updated_at: new Date().toISOString() })
                .eq("id", sub.id);
              totalDeleted++;
            } else if (err.statusCode === 401) {
              console.error("VAPID invalid (401) - check keys!", err);
              throw new Error("VAPID keys mismatch");
            } else {
              totalFailed++;
              console.error("Push failed:", err);
            }
          }
        }
      }
    }

    // Update meta stats
    await supabase
      .from("meta")
      .upsert({
        key: "daily_birthday_check",
        value: {
          last_run_date: new Date().toISOString().split("T")[0],
          last_stats: { sent: totalSent, failed: totalFailed, deleted: totalDeleted },
        },
      });

    return new Response(
      JSON.stringify({ success: true, sent: totalSent, failed: totalFailed, deleted: totalDeleted }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});