import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Check } from "lucide-react";
import { useNavigate } from "react-router-dom";

const plans = [
  {
    name: "Free Trial",
    priceUGX: "0 UGX",
    priceUSD: "$0",
    period: "per month",
    features: [
      "3 AI image generations",
      "3 AI image edits",
      "Standard AI models",
      "Basic editing tools (crop, brightness, resize)",
      'Stylish watermark: "Garrison AI Photo Studio"',
      "Community support",
    ],
    popular: false,
    current: true,
  },
  {
    name: "Starter Plan",
    priceUGX: "20,000 UGX",
    priceUSD: "$5",
    period: "per month",
    features: [
      "50 AI image generations",
      "30 image edits",
      "Faster generation",
      "No watermark",
      "Background remover",
      "Save up to 10 projects",
      "Email support",
    ],
    popular: false,
  },
  {
    name: "Pro Creator",
    priceUGX: "60,000 UGX",
    priceUSD: "$15",
    period: "per month",
    features: [
      "300 image generations",
      "150 image edits",
      "HD / 4K output",
      "AI upscaler, smart background changer",
      "No watermark",
      "Priority generation speed",
      "Save up to 100 projects",
      "Priority support",
    ],
    popular: true,
  },
  {
    name: "Studio Pro+",
    priceUGX: "150,000 UGX",
    priceUSD: "$40",
    period: "per month",
    features: [
      "Unlimited image generations and edits",
      "Bulk processing",
      "Team workspace (up to 5 users)",
      "Commercial usage rights",
      "API access",
      "No watermark",
      "Dedicated support",
    ],
    popular: false,
  },
  {
    name: "Enterprise",
    priceUGX: "From 500,000 UGX",
    priceUSD: "From $130",
    period: "per month",
    features: [
      "Custom model fine-tuning",
      "Private AI instance",
      "Unlimited team members",
      "API with high-volume usage",
      "White-label option",
      "Dedicated account manager",
    ],
    popular: false,
  },
];

const Pricing = () => {
  const navigate = useNavigate();

  const handleWhatsAppContact = () => {
    window.open(
      "https://wa.me/256756530349?text=Hello%20Garrison%20AI%20Photo%20Studio%2C%20I%20would%20like%20to%20upgrade%20my%20plan.",
      "_blank"
    );
  };

  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <Button
            variant="ghost"
            onClick={() => navigate("/")}
            className="mb-4"
          >
            ← Back to Studio
          </Button>
          <h1 className="text-4xl font-bold text-foreground mb-4">
            Choose Your Plan
          </h1>
          <p className="text-muted-foreground text-lg">
            Start creating amazing AI-powered images today
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
          {plans.map((plan) => (
            <Card
              key={plan.name}
              className={`p-6 relative ${
                plan.popular
                  ? "border-primary shadow-lg scale-105"
                  : "border-border"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground px-4 py-1 rounded-full text-sm font-semibold">
                  MOST POPULAR
                </div>
              )}

              <div className="space-y-4">
                <h3 className="text-xl font-bold text-foreground">
                  {plan.name}
                </h3>
                <div>
                  <p className="text-3xl font-bold text-foreground">
                    {plan.priceUGX}
                  </p>
                  <p className="text-lg text-muted-foreground">
                    {plan.priceUSD}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {plan.period}
                  </p>
                </div>

                <ul className="space-y-2">
                  {plan.features.map((feature, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-sm text-foreground"
                    >
                      <Check className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                {!plan.current ? (
                  <Button
                    onClick={handleWhatsAppContact}
                    className="w-full"
                    variant={plan.popular ? "default" : "outline"}
                  >
                    Contact Management on WhatsApp
                  </Button>
                ) : (
                  <Button className="w-full" variant="secondary" disabled>
                    Current Plan
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>

        <div className="mt-12 text-center">
          <p className="text-muted-foreground">
            Need a custom solution? Contact us on WhatsApp at{" "}
            <a
              href="https://wa.me/256756530349"
              className="text-primary hover:underline"
            >
              +256756530349
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Pricing;
