"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Car,
  Gauge,
  Calendar,
  ShieldCheck,
  CalendarClock,
  Plus,
  Trash2,
  Loader2,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { createVehicleSchema, type CreateVehicleInput } from "@/lib/validators/vehicle";

const vehicleFieldResolver = zodResolver(createVehicleSchema.omit({ driverId: true }));

interface VehicleFormValues {
  vehicles: Omit<CreateVehicleInput, "driverId">[];
}

interface VehicleRegistrationFormProps {
  driverId: number;
}

const emptyVehicle = {
  make: "",
  model: "",
  year: new Date().getFullYear(),
  insurancePolicy: "",
  insuranceExpiry: "" as unknown as Date,
};

export default function VehicleRegistrationForm({ driverId }: VehicleRegistrationFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  const [expiryWarnings, setExpiryWarnings] = useState<Record<number, boolean>>({});

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<VehicleFormValues>({
    defaultValues: { vehicles: [{ ...emptyVehicle }] },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "vehicles" });

  const onSubmit = async (data: VehicleFormValues) => {
    setIsSubmitting(true);
    let successCount = 0;

    for (const vehicle of data.vehicles) {
      try {
        const res = await fetch("/api/vehicles", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...vehicle, driverId }),
        });

        if (res.ok) {
          successCount++;
        } else {
          const body = await res.json();
          toast.error(body.error ?? "Failed to register vehicle");
        }
      } catch {
        toast.error("Network error. Please check your connection.");
      }
    }

    if (successCount === data.vehicles.length) {
      setIsComplete(true);
    }

    setIsSubmitting(false);
  };

  if (isComplete) {
    return (
      <div className="text-center py-16">
        <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 className="w-8 h-8 text-emerald-600" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">You&apos;re All Set!</h1>
        <p className="text-gray-500 mb-8">
          Your driver application has been submitted.<br />We&apos;ll be in touch shortly.
        </p>
        <button
          type="button"
          onClick={() => router.push("/dashboard")}
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-3 rounded-lg transition"
        >
          Go to Dashboard
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {fields.map((field, index) => (
        <div key={field.id} className="relative">
          {fields.length > 1 && (
            <button
              type="button"
              onClick={() => remove(index)}
              className="absolute top-0 right-0 text-gray-400 hover:text-red-500 transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}

          <div className="space-y-4">
            <div>
              <Label htmlFor={`make-${index}`}>Vehicle Make</Label>
              <div className="relative mt-1.5">
                <Car className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  id={`make-${index}`}
                  placeholder="Toyota"
                  className="pl-10"
                  required
                  {...register(`vehicles.${index}.make`)}
                />
              </div>
              {errors.vehicles?.[index]?.make && (
                <p className="text-sm text-destructive mt-1">{errors.vehicles[index].make.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor={`model-${index}`}>Vehicle Model</Label>
              <div className="relative mt-1.5">
                <Gauge className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  id={`model-${index}`}
                  placeholder="Camry"
                  className="pl-10"
                  required
                  {...register(`vehicles.${index}.model`)}
                />
              </div>
              {errors.vehicles?.[index]?.model && (
                <p className="text-sm text-destructive mt-1">{errors.vehicles[index].model.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor={`year-${index}`}>Vehicle Year</Label>
              <div className="relative mt-1.5">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  id={`year-${index}`}
                  type="number"
                  placeholder="2023"
                  min={1990}
                  max={new Date().getFullYear() + 1}
                  className="pl-10"
                  required
                  {...register(`vehicles.${index}.year`, { valueAsNumber: true })}
                />
              </div>
              {errors.vehicles?.[index]?.year && (
                <p className="text-sm text-destructive mt-1">{errors.vehicles[index].year.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor={`insurancePolicy-${index}`}>Insurance Policy Number</Label>
              <div className="relative mt-1.5">
                <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  id={`insurancePolicy-${index}`}
                  placeholder="POL-12345678"
                  className="pl-10"
                  required
                  {...register(`vehicles.${index}.insurancePolicy`)}
                />
              </div>
              {errors.vehicles?.[index]?.insurancePolicy && (
                <p className="text-sm text-destructive mt-1">{errors.vehicles[index].insurancePolicy.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor={`insuranceExpiry-${index}`}>Insurance Expiry Date</Label>
              <div className="relative mt-1.5">
                <CalendarClock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  id={`insuranceExpiry-${index}`}
                  type="date"
                  className="pl-10"
                  required
                  {...register(`vehicles.${index}.insuranceExpiry`)}
                  onChange={(e) => {
                    const d = new Date(e.target.value);
                    setExpiryWarnings((prev) => ({
                      ...prev,
                      [index]: d < new Date(),
                    }));
                  }}
                />
              </div>
              {expiryWarnings[index] && (
                <p className="text-sm text-amber-600 mt-1">Insurance is expired</p>
              )}
              {errors.vehicles?.[index]?.insuranceExpiry && (
                <p className="text-sm text-destructive mt-1">{errors.vehicles[index].insuranceExpiry.message}</p>
              )}
            </div>
          </div>

          {index < fields.length - 1 && (
            <div className="border-t border-gray-200 my-6" />
          )}
        </div>
      ))}

      <button
        type="button"
        onClick={() => append({ ...emptyVehicle })}
        className="w-full border border-dashed border-gray-300 text-gray-500 hover:text-gray-700 hover:border-gray-400 font-medium py-3 rounded-lg transition flex items-center justify-center gap-2"
      >
        <Plus className="w-4 h-4" />
        Add Another Vehicle
      </button>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => router.push("/signup")}
          className="flex-1 border border-gray-300 text-gray-700 font-medium py-3 rounded-lg hover:bg-gray-50 transition"
        >
          <ArrowLeft className="w-4 h-4 inline mr-1" />
          Back
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-medium py-3 rounded-lg transition"
        >
          {isSubmitting ? (
            <Loader2 className="w-4 h-4 animate-spin mx-auto" />
          ) : (
            "Complete Sign-Up"
          )}
        </button>
      </div>
    </form>
  );
}
