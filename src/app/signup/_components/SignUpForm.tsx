"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  User,
  Mail,
  Phone,
  CreditCard,
  MapPin,
  Loader2,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { createDriverSchema, type CreateDriverInput } from "@/lib/validators/driver";

const driverFormResolver = zodResolver(createDriverSchema);

const CA_PROVINCES = [
  "Alberta","British Columbia","Manitoba","New Brunswick","Newfoundland",
  "Nova Scotia","Ontario","Prince Edward Island","Quebec","Saskatchewan",
] as const;

const US_STATES = [
  "Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut","Delaware",
  "Florida","Georgia","Hawaii","Idaho","Illinois","Indiana","Iowa","Kansas",
  "Kentucky","Louisiana","Maine","Maryland","Massachusetts","Michigan","Minnesota","Mississippi",
  "Missouri","Montana","Nebraska","Nevada","New Hampshire","New Jersey","New Mexico","New York",
  "North Carolina","North Dakota","Ohio","Oklahoma","Oregon","Pennsylvania","Rhode Island",
  "South Carolina","South Dakota","Tennessee","Texas","Utah","Vermont","Virginia","Washington",
  "West Virginia","Wisconsin","Wyoming",
] as const;

interface SignUpFormProps {
  campaignId: number | null;
}

function SignUpForm({ campaignId }: SignUpFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateDriverInput>({
    resolver: driverFormResolver,
    mode: "onTouched",
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      licenseNumber: "",
      licenseState: "",
      campaignId: campaignId ?? 1,
    },
  });

  const onSubmit = async (data: CreateDriverInput) => {
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/drivers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const body = await res.json();

      if (!res.ok) {
        if (res.status === 409) {
          toast.error("This email is already signed up for this campaign.");
        } else if (res.status === 404) {
          toast.error("Campaign not found. Please use a valid campaign link.");
        } else if (res.status === 422) {
          toast.error(body.details?.[0]?.message ?? "Please fix the form errors.");
        } else {
          toast.error("Something went wrong. Please try again.");
        }
        return;
      }

      router.push(`/vehicle-registration?driverId=${body.id}`);
    } catch {
      toast.error("Network error. Please check your connection.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <input type="hidden" {...register("campaignId", { valueAsNumber: true })} />

      <div>
        <Label htmlFor="fullName">Full Name</Label>
        <div className="relative mt-1.5">
          <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            id="fullName"
            placeholder="John Doe"
            className="pl-10"
            required
            {...register("fullName")}
          />
        </div>
        {errors.fullName && (
          <p className="text-sm text-destructive mt-1">{errors.fullName.message}</p>
        )}
      </div>

      <div>
        <Label htmlFor="email">Email</Label>
        <div className="relative mt-1.5">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            id="email"
            type="email"
            placeholder="john@example.com"
            className="pl-10"
            required
            {...register("email")}
          />
        </div>
        {errors.email && (
          <p className="text-sm text-destructive mt-1">{errors.email.message}</p>
        )}
      </div>

      <div>
        <Label htmlFor="phone">Phone Number</Label>
        <div className="relative mt-1.5">
          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            id="phone"
            type="tel"
            placeholder="(555) 123-4567"
            className="pl-10"
            required
            {...register("phone")}
          />
        </div>
        {errors.phone && (
          <p className="text-sm text-destructive mt-1">{errors.phone.message}</p>
        )}
      </div>

      <div>
        <Label htmlFor="licenseNumber">Driver&apos;s License Number</Label>
        <div className="relative mt-1.5">
          <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            id="licenseNumber"
            placeholder="D123-456-78-901"
            className="pl-10"
            required
            {...register("licenseNumber")}
          />
        </div>
        {errors.licenseNumber && (
          <p className="text-sm text-destructive mt-1">{errors.licenseNumber.message}</p>
        )}
      </div>

      <div>
        <Label htmlFor="licenseState">License State / Province</Label>
        <div className="relative mt-1.5">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none z-10" />
          <select
            id="licenseState"
            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent appearance-none bg-white transition"
            required
            {...register("licenseState")}
          >
            <option value="">Select state / province</option>
            <optgroup label="Canada">
              {CA_PROVINCES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </optgroup>
            <optgroup label="United States">
              {US_STATES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </optgroup>
          </select>
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
            <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
        {errors.licenseState && (
          <p className="text-sm text-destructive mt-1">{errors.licenseState.message}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-medium py-3 rounded-lg transition"
      >
        {isSubmitting ? (
          <Loader2 className="w-4 h-4 animate-spin mx-auto" />
        ) : (
          "Continue to Vehicle Registration"
        )}
      </button>
    </form>
  );
}

export default SignUpForm;
