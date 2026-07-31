"use client";

import {
  ArrowLeft,
  Building2,
  CheckCircle,
  Clock,
  CreditCard,
  IndianRupee,
  RotateCcw,
  Save,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { useLibrary } from "@/lib/store";
import type { LibrarySettings, Section } from "@/lib/types";

function formatFloorLabel(section: Section) {
  return `${section.floor} - ${section.side}`;
}

function readFormValues(
  form: HTMLFormElement,
  sections: Section[]
): {
  settings: LibrarySettings;
  sections: Section[];
} {
  const formData = new FormData(form);

  const settings: LibrarySettings = {
    name: String(formData.get("name") || "").trim(),
    address: String(formData.get("address") || "").trim(),
    phone: String(formData.get("phone") || "").trim(),
    upiId: String(formData.get("upiId") || "").trim(),
    openingTime: String(formData.get("openingTime") || "06:00"),
    closingTime: String(formData.get("closingTime") || "23:00"),
  };

  const updatedSections = sections.map((section) => {
    const priceValue = Number(formData.get(`price-${section.id}`));

    return {
      ...section,
      monthlyPrice:
        Number.isFinite(priceValue) && priceValue > 0
          ? priceValue
          : section.monthlyPrice,
    };
  });

  return {
    settings,
    sections: updatedSections,
  };
}

export default function AdminSettingsPage() {
  const router = useRouter();
  const { data, setData } = useLibrary();

  const formRef = useRef<HTMLFormElement | null>(null);

  const [savedMessage, setSavedMessage] = useState("");

  const formKey = useMemo(() => {
    const sectionKey = data.sections
      .map((section) => `${section.id}-${section.monthlyPrice}`)
      .join("-");

    return `${data.settings.name}-${data.settings.address}-${data.settings.phone}-${data.settings.upiId}-${data.settings.openingTime}-${data.settings.closingTime}-${sectionKey}`;
  }, [data.settings, data.sections]);

  function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const result = readFormValues(event.currentTarget, data.sections);

    setData({
      ...data,
      settings: result.settings,
      sections: result.sections,
    });

    setSavedMessage("Settings saved successfully. Changes are now applied across website.");
  }

  function clearTestingData() {
    const ok = confirm(
      "Clear all students, payments and seat bookings? Library settings and prices will stay saved."
    );

    if (!ok) return;

    const currentFormData = formRef.current
      ? readFormValues(formRef.current, data.sections)
      : {
          settings: data.settings,
          sections: data.sections,
        };

    setData({
      ...data,
      settings: currentFormData.settings,
      sections: currentFormData.sections,
      students: [],
      payments: [],
      seats: data.seats.map((seat) => ({
        ...seat,
        status: "available",
        studentId: undefined,
      })),
    });

    setSavedMessage("Testing data cleared. Settings and prices are saved.");
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <form
        id="settings-form"
        key={formKey}
        ref={formRef}
        onSubmit={handleSave}
        onChange={() => setSavedMessage("")}
        className="mx-auto max-w-md p-4 pb-28"
      >
        <button
          type="button"
          onClick={() => router.push("/admin")}
          className="mb-4 flex items-center gap-2 text-slate-600"
        >
          <ArrowLeft size={20} />
          Back
        </button>

        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>

        <p className="mt-1 text-slate-500">
          Edit details and click Save Changes
        </p>

        {savedMessage && (
          <div className="mt-4 flex items-start gap-2 rounded-2xl border border-green-100 bg-green-50 p-4 text-green-700">
            <CheckCircle size={18} className="mt-0.5 shrink-0" />
            <p className="text-sm font-bold">{savedMessage}</p>
          </div>
        )}

        <section className="mt-5 rounded-2xl bg-white p-4 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <Building2 className="text-blue-600" size={20} />
            <h2 className="font-bold text-slate-900">Library Details</h2>
          </div>

          <div className="space-y-4">
            <InputField
              label="Library Name"
              name="name"
              defaultValue={data.settings.name}
              placeholder="Laxmi Narayan Study Center"
            />

            <InputField
              label="Address"
              name="address"
              defaultValue={data.settings.address}
              placeholder="Nagpur, Maharashtra"
            />

            <InputField
              label="Phone Number"
              name="phone"
              defaultValue={data.settings.phone}
              placeholder="Library contact number"
              maxLength={10}
            />
          </div>
        </section>

        <section className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <Clock className="text-slate-700" size={20} />
            <h2 className="font-bold text-slate-900">Library Timing</h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-semibold text-slate-700">
                Opening Time
              </label>

              <input
                name="openingTime"
                type="time"
                defaultValue={data.settings.openingTime}
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="text-sm font-semibold text-slate-700">
                Closing Time
              </label>

              <input
                name="closingTime"
                type="time"
                defaultValue={data.settings.closingTime}
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-600"
              />
            </div>
          </div>
        </section>

        <section className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <CreditCard className="text-green-600" size={20} />
            <h2 className="font-bold text-slate-900">UPI Payment</h2>
          </div>

          <InputField
            label="UPI ID"
            name="upiId"
            defaultValue={data.settings.upiId}
            placeholder="example@upi"
          />

          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center">
            <div className="mx-auto flex h-40 w-40 items-center justify-center rounded-2xl border bg-white">
              <div>
                <p className="text-sm font-semibold text-slate-500">
                  QR Placeholder
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Real QR upload later
                </p>
              </div>
            </div>

            <p className="mt-3 text-sm text-slate-500">
              UPI shown on payment page after saving.
            </p>
          </div>
        </section>

        <section className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <IndianRupee className="text-yellow-600" size={20} />
            <h2 className="font-bold text-slate-900">Section Prices</h2>
          </div>

          <div className="space-y-3">
            {data.sections.map((section) => (
              <div
                key={section.id}
                className="rounded-2xl border border-slate-100 bg-slate-50 p-3"
              >
                <div className="mb-2">
                  <p className="text-sm font-bold text-slate-900">
                    {formatFloorLabel(section)}
                  </p>

                  <p className="mt-0.5 text-xs text-slate-500">
                    {section.amenities.join(" · ")}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-500">₹</span>

                  <input
                    name={`price-${section.id}`}
                    type="number"
                    defaultValue={section.monthlyPrice}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-bold outline-none focus:border-blue-600"
                  />

                  <span className="text-sm font-semibold text-slate-500">
                    /month
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-4 rounded-2xl border border-red-100 bg-red-50 p-4">
          <div className="flex items-start gap-3">
            <RotateCcw className="mt-0.5 text-red-600" size={20} />

            <div className="flex-1">
              <h2 className="font-bold text-red-700">Testing Reset</h2>

              <p className="mt-1 text-sm leading-6 text-red-600">
                This clears students, payments and bookings. Library settings
                and prices will remain saved.
              </p>

              <button
                type="button"
                onClick={clearTestingData}
                className="mt-4 w-full rounded-xl bg-red-600 py-3 text-sm font-bold text-white"
              >
                Clear All Testing Data
              </button>
            </div>
          </div>
        </section>
      </form>

      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white p-4">
        <div className="mx-auto max-w-md">
          <button
            type="submit"
            form="settings-form"
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 py-4 text-sm font-black text-white"
          >
            <Save size={18} />
            Save Changes
          </button>
        </div>
      </div>
    </main>
  );
}

function InputField({
  label,
  name,
  defaultValue,
  placeholder,
  maxLength,
}: {
  label: string;
  name: string;
  defaultValue: string;
  placeholder: string;
  maxLength?: number;
}) {
  return (
    <div>
      <label className="text-sm font-semibold text-slate-700">{label}</label>

      <input
        name={name}
        defaultValue={defaultValue}
        maxLength={maxLength}
        placeholder={placeholder}
        className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-600"
      />
    </div>
  );
}