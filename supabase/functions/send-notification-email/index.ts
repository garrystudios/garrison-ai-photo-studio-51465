import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@4.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface NotificationRequest {
  userEmail: string;
  userName: string;
  signupDate: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { userEmail, userName, signupDate }: NotificationRequest =
      await req.json();

    console.log("Sending notification emails for new user:", userName);

    // Send notification to management
    const managementEmail = await resend.emails.send({
      from: "Garrison AI Photo Studio <onboarding@resend.dev>",
      to: ["studiosgarrison672@gmail.com"],
      subject: "New User Signup - Garrison AI Photo Studio",
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2 style="color: #6366f1;">New User Registration</h2>
          <p>A new user has signed up for Garrison AI Photo Studio:</p>
          <ul>
            <li><strong>Name:</strong> ${userName}</li>
            <li><strong>Email:</strong> ${userEmail}</li>
            <li><strong>Signup Date:</strong> ${signupDate}</li>
          </ul>
          <p style="color: #666; font-size: 12px; margin-top: 20px;">
            This is an automated notification from Garrison AI Photo Studio.
          </p>
        </div>
      `,
    });

    // Send welcome email to user
    const welcomeEmail = await resend.emails.send({
      from: "Garrison AI Photo Studio <onboarding@resend.dev>",
      to: [userEmail],
      subject: "Welcome to Garrison AI Photo Studio! 🎨",
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #6366f1;">Welcome to Garrison AI Photo Studio!</h1>
          <p>Hi ${userName},</p>
          <p>Thank you for joining Garrison AI Photo Studio! We're excited to have you on board.</p>
          
          <div style="background: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Your Free Trial Includes:</h3>
            <ul>
              <li>✨ 3 AI image generations</li>
              <li>🎨 3 AI image edits</li>
              <li>🖼️ Basic editing tools</li>
              <li>📚 Community support</li>
            </ul>
          </div>

          <p>Ready to create stunning images? Head over to your studio and start creating!</p>
          
          <p>Need more? Check out our <a href="${Deno.env.get("SITE_URL") || "https://your-site.lovable.app"}/pricing" style="color: #6366f1;">pricing plans</a> for unlimited creativity.</p>

          <p style="margin-top: 30px;">Happy creating! 🚀</p>
          <p><strong>The Garrison AI Photo Studio Team</strong></p>

          <hr style="margin: 30px 0; border: none; border-top: 1px solid #e5e7eb;" />
          
          <p style="color: #666; font-size: 12px;">
            Questions? Contact us at <a href="mailto:studiosgarrison672@gmail.com" style="color: #6366f1;">studiosgarrison672@gmail.com</a><br/>
            or WhatsApp: <a href="https://wa.me/256756530349" style="color: #6366f1;">+256756530349</a>
          </p>
        </div>
      `,
    });

    console.log("Management email sent:", managementEmail);
    console.log("Welcome email sent:", welcomeEmail);

    return new Response(
      JSON.stringify({
        success: true,
        managementEmailId: managementEmail.data?.id,
        welcomeEmailId: welcomeEmail.data?.id,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error sending notification emails:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
