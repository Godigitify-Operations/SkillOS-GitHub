"use client";

import { useId, useMemo, useRef, useState } from "react";
import { City, Country, State } from "country-state-city";
import { Camera, Check, ChevronsUpDown, Eye, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { comingSoon } from "@/lib/coming-soon";
import { cn } from "@/lib/utils";
import { ApiError, getErrorMessage } from "@/services/errors";
import {
  useCityOptions,
  useDeleteProfileImageMutation,
  useMyProfile,
  useStateOptions,
  useUpdateMyInstituteMutation,
  useUpdateMyProfileMutation,
  useUploadProfileImageMutation,
} from "@/features/account/data/queries";
import { useOnboardingProfile } from "@/features/onboarding/data/queries";
import {
  useMySkillPassport,
  useUpdatePassportSettingsMutation,
} from "@/features/skill-passport/data/queries";
import { Field, fieldAria } from "@/components/form/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { InstituteProfileDto, UserResponse } from "@/services/types/auth-types";
import type { CompleteOnboardingPayload } from "@/features/onboarding/schemas/onboarding";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { QueryErrorState } from "@/components/shared/query-error-state";
import { getInitials } from "@/lib/initials";
import { CONTROL_SIZE, SECTION_CARD, SettingsSectionSkeleton } from "./settings-parts";

const HEADLINE_MAX = 120;
const NAME_MAX = 100;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const EMAIL_HELP = "Changing your sign-in email is coming soon.";
const PHONE_HELP = "Phone verification is coming soon.";

interface ProfileForm {
  first: string;
  last: string;
  fullName: string;
  phone: string;
  state: string;
  city: string;
  headline: string;
}

function splitName(fullName: string | null | undefined): { first: string; last: string } {
  const parts = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  return { first: parts[0] ?? "", last: parts.slice(1).join(" ") };
}

function CampusCard({ onboarding }: { onboarding: CompleteOnboardingPayload | null | undefined }) {
  const isCampus = Boolean(onboarding?.universityId);
  const rows: [string, string | null | undefined][] = isCampus
    ? [
      ["University", onboarding?.universityName],
      ["Programme", onboarding?.course],
    ]
    : [
      ["Institution", onboarding?.institution],
      ["Course", onboarding?.course],
    ];

  return (
    <Card className={SECTION_CARD}>
      <CardHeader>
        <CardTitle>{isCampus ? "Campus" : "Education"}</CardTitle>
        <CardAction className="text-xs font-semibold text-muted-foreground">
          {isCampus ? "Managed by your institute" : "From your onboarding"}
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
          {rows.map(([label, value]) => (
            <div key={label} className="rounded-xl bg-slate-50 px-4 py-3">
              <dt className="text-xs font-semibold text-slate-500">{label}</dt>
              <dd className="m-0 mt-0.5 text-sm font-semibold text-slate-900">{value?.trim() || "Not set"}</dd>
            </div>
          ))}
        </dl>
        <div className="text-[13px] text-slate-600">
          {isCampus ? (
            <>
              Something wrong here?{" "}
              <Button variant="link" className="h-auto p-0 text-[13px] font-semibold" onClick={() => comingSoon("Contacting your institute admin")}>
                Contact your institute admin
              </Button>
            </>
          ) : (
            "Change these under Learning profile."
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function ProfileForm({
  profile,
  headline,
  headlineAvailable,
  showHeadline = true,
  portalMode = false,
}: {
  profile: UserResponse;
  headline: string;
  headlineAvailable: boolean;
  showHeadline?: boolean;
  portalMode?: boolean;
}) {
  const ids = {
    first: useId(),
    last: useId(),
    fullName: useId(),
    email: useId(),
    phone: useId(),
    state: useId(),
    city: useId(),
    headline: useId(),
  };
  const name = splitName(profile.fullName);
  const resolvedFullName = (profile.fullName ?? `${profile.firstName ?? name.first} ${profile.lastName ?? name.last}`).trim();
  const [base, setBase] = useState<ProfileForm>({
    first: profile.firstName ?? name.first,
    last: profile.lastName ?? name.last,
    fullName: resolvedFullName,
    phone: profile.phone ?? "",
    state: profile.state ?? "",
    city: profile.location ?? "",
    headline,
  });
  const [form, setForm] = useState<ProfileForm>(base);
  const updateProfile = useUpdateMyProfileMutation();
  const updatePassport = useUpdatePassportSettingsMutation();

  const isSaving = updateProfile.isPending || updatePassport.isPending;
  const dirty = (Object.keys(base) as (keyof ProfileForm)[]).some((k) => base[k] !== form[k]);
  const set = (key: keyof ProfileForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = async () => {
    const nextSplit = portalMode ? splitName(form.fullName) : { first: form.first.trim(), last: form.last.trim() };
    const profileChanged = portalMode
      ? form.fullName.trim() !== base.fullName || form.phone.trim() !== base.phone
      : form.first.trim() !== base.first ||
        form.last.trim() !== base.last ||
        form.phone.trim() !== base.phone ||
        form.state.trim() !== base.state ||
        form.city.trim() !== base.city;
    const headlineChanged = form.headline.trim() !== base.headline.trim();

    if (!profileChanged && !headlineChanged) return;

    if (profileChanged) {
      try {
        await updateProfile.mutateAsync({
          firstName: nextSplit.first || null,
          lastName: nextSplit.last || null,
          phone: form.phone.trim() || null,
          location: portalMode ? null : (form.city.trim() || null),
          state: portalMode ? null : (form.state.trim() || null),
        });
      } catch (error) {
        toast.error(getErrorMessage(error, "We couldn't save your profile details."));
        return;
      }
    }

    if (headlineChanged) {
      try {
        await updatePassport.mutateAsync({ titleBadge: form.headline.trim() });
      } catch (error) {
        toast.error(getErrorMessage(error, "We couldn't save your headline."));
        return;
      }
    }

    const saved: ProfileForm = {
      first: nextSplit.first,
      last: nextSplit.last,
      fullName: portalMode ? form.fullName.trim() : `${nextSplit.first} ${nextSplit.last}`.trim(),
      phone: form.phone.trim(),
      state: form.state.trim(),
      city: form.city.trim(),
      headline: form.headline.trim(),
    };
    setBase(saved);
    setForm(saved);
    toast.success("Profile saved");
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [removeConfirmOpen, setRemoveConfirmOpen] = useState(false);
  const [stateOpen, setStateOpen] = useState(false);
  const [stateSearch, setStateSearch] = useState("");
  const { data: stateOptions = [], isLoading: isStatesLoading } = useStateOptions(stateOpen);
  const [cityOpen, setCityOpen] = useState(false);
  const [citySearch, setCitySearch] = useState("");
  const { data: cityOptions = [], isLoading: isCitiesLoading } = useCityOptions(form.state || undefined, cityOpen);
  const trimmedStateSearch = stateSearch.trim();
  const hasExactStateMatch = stateOptions.some((s) => s.toLowerCase() === trimmedStateSearch.toLowerCase());
  const trimmedCitySearch = citySearch.trim();
  const hasExactCityMatch = cityOptions.some((c) => c.toLowerCase() === trimmedCitySearch.toLowerCase());
  const uploadPhoto = useUploadProfileImageMutation();
  const deletePhoto = useDeleteProfileImageMutation();
  const photoBusy = uploadPhoto.isPending || deletePhoto.isPending;

  const fullName = `${base.first} ${base.last}`.trim() || profile.userName;
  const hasPhoto = Boolean(profile.profileImageUrl);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!ALLOWED_PHOTO_TYPES.has(file.type)) {
      toast.error("Please select a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      toast.error("Profile photo must be 5 MB or smaller.");
      return;
    }

    try {
      await uploadPhoto.mutateAsync(file);
      toast.success("Profile photo updated");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handlePhotoRemove = async () => {
    try {
      await deletePhoto.mutateAsync();
      setViewerOpen(false);
      toast.success("Profile photo removed");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
  const headlineHelp = headlineAvailable
    ? `${form.headline.length} / ${HEADLINE_MAX}`
    : "Your Skill Passport isn't set up yet, so there's nowhere to show a headline.";

  return (
    <>
      <Card className={SECTION_CARD}>
        <CardContent className="flex flex-wrap items-center gap-5">
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => (hasPhoto ? setViewerOpen(true) : fileInputRef.current?.click())}
              disabled={photoBusy}
              aria-label={hasPhoto ? "View profile photo" : "Upload profile photo"}
              className="relative block rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Avatar className="size-[84px]">
                <AvatarImage src={profile.profileImageUrl ?? undefined} alt={fullName} />
                <AvatarFallback className="bg-primary text-2xl font-extrabold text-primary-foreground">
                  {getInitials(fullName)}
                </AvatarFallback>
              </Avatar>
              {photoBusy ? (
                <span className="absolute inset-0 flex items-center justify-center rounded-full bg-slate-900/45 text-white">
                  <Loader2 className="size-6 animate-spin" />
                </span>
              ) : null}
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={photoBusy}
              title={hasPhoto ? "Change photo" : "Upload photo"}
              aria-label={hasPhoto ? "Change photo" : "Upload photo"}
              className="absolute -bottom-0.5 -right-0.5 flex size-7 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:opacity-50"
            >
              <Camera className="size-3.5" />
            </button>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <CardTitle>Profile picture</CardTitle>
            {!portalMode && (
              <CardDescription>
                Shown on your Skill Passport, leaderboards and to your instructors. JPG, PNG or WebP, up to 5 MB.
              </CardDescription>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handlePhotoSelect}
            />
            {hasPhoto ? (
              <div className="flex items-center gap-2 pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200/80 hover:text-slate-900"
                  disabled={photoBusy}
                  title="View photo"
                  aria-label="View photo"
                  onClick={() => setViewerOpen(true)}
                >
                  <Eye className="size-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8 rounded-full bg-rose-50 text-destructive hover:bg-rose-100 hover:text-destructive"
                  disabled={photoBusy}
                  title="Remove photo"
                  aria-label="Remove photo"
                  onClick={() => setRemoveConfirmOpen(true)}
                >
                  {deletePhoto.isPending ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                </Button>
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Dialog open={viewerOpen} onOpenChange={setViewerOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Profile photo</DialogTitle>
          </DialogHeader>
          {profile.profileImageUrl ? (
            <div className="flex justify-center py-2">
              <img
                src={profile.profileImageUrl}
                alt={fullName}
                className="max-h-[70vh] w-full rounded-xl object-contain"
              />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <AlertDialog open={removeConfirmOpen} onOpenChange={setRemoveConfirmOpen}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove profile photo?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete your profile photo. You can upload a new one at any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletePhoto.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deletePhoto.isPending}
              onClick={() => {
                setRemoveConfirmOpen(false);
                void handlePhotoRemove();
              }}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Card className={SECTION_CARD}>
        <CardHeader>
          <CardTitle>Basic details</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
            {portalMode ? (
              <Field label="Full name" htmlFor={ids.fullName} className="sm:col-span-2">
                <Input
                  id={ids.fullName}
                  className={CONTROL_SIZE}
                  value={form.fullName}
                  onChange={set("fullName")}
                  maxLength={NAME_MAX * 2}
                  autoComplete="name"
                />
              </Field>
            ) : (
              <>
                <Field label="First name" htmlFor={ids.first}>
                  <Input id={ids.first} className={CONTROL_SIZE} value={form.first} onChange={set("first")} maxLength={NAME_MAX} autoComplete="given-name" />
                </Field>
                <Field label="Last name" htmlFor={ids.last}>
                  <Input id={ids.last} className={CONTROL_SIZE} value={form.last} onChange={set("last")} maxLength={NAME_MAX} autoComplete="family-name" />
                </Field>
              </>
            )}
            <Field
              label="Email"
              htmlFor={ids.email}
              description={EMAIL_HELP}
            >
              <Input
                id={ids.email}
                className={CONTROL_SIZE}
                value={profile.email ?? ""}
                disabled
                {...fieldAria(ids.email, undefined, EMAIL_HELP)}
              />
            </Field>
            <Field
              label="Phone"
              htmlFor={ids.phone}
              description={PHONE_HELP}
            >
              <Input
                id={ids.phone}
                type="tel"
                maxLength={20}
                className={CONTROL_SIZE}
                value={form.phone}
                onChange={set("phone")}
                autoComplete="tel"
                {...fieldAria(ids.phone, undefined, PHONE_HELP)}
              />
            </Field>
            {!portalMode && (
              <>
            <Field label="State" htmlFor={ids.state}>
              <Popover open={stateOpen} onOpenChange={setStateOpen}>
                <PopoverTrigger
                  render={
                    <Button
                      id={ids.state}
                      type="button"
                      variant="outline"
                      role="combobox"
                      aria-expanded={stateOpen}
                      className={cn(
                        CONTROL_SIZE,
                        "w-full justify-between font-normal",
                        !form.state && "text-muted-foreground",
                      )}
                    />
                  }
                >
                  <span className="truncate">{form.state || "Select state"}</span>
                  <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                </PopoverTrigger>
                <PopoverContent align="start" className="w-(--anchor-width) p-0">
                  <Command>
                    <CommandInput
                      placeholder="Search state..."
                      value={stateSearch}
                      onValueChange={setStateSearch}
                    />
                    <CommandList>
                      {isStatesLoading ? (
                        <div className="flex items-center justify-center py-6 text-xs text-muted-foreground">
                          <Loader2 className="mr-2 size-3.5 animate-spin" />
                          Loading states...
                        </div>
                      ) : (
                        <>
                          {stateOptions.length === 0 && !trimmedStateSearch ? (
                            <CommandEmpty>No states found.</CommandEmpty>
                          ) : null}
                          <CommandGroup>
                            {stateOptions.map((state) => (
                              <CommandItem
                                key={state}
                                value={state}
                                onSelect={() => {
                                  setForm((f) => ({
                                    ...f,
                                    state,
                                    city: f.state.toLowerCase() === state.toLowerCase() ? f.city : "",
                                  }));
                                  setStateOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 size-4",
                                    form.state.toLowerCase() === state.toLowerCase() ? "opacity-100" : "opacity-0",
                                  )}
                                />
                                {state}
                              </CommandItem>
                            ))}
                            {trimmedStateSearch && !hasExactStateMatch ? (
                              <CommandItem
                                value={`custom:${trimmedStateSearch}`}
                                onSelect={() => {
                                  setForm((f) => ({
                                    ...f,
                                    state: trimmedStateSearch,
                                    city: f.state.toLowerCase() === trimmedStateSearch.toLowerCase() ? f.city : "",
                                  }));
                                  setStateOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 size-4",
                                    form.state.toLowerCase() === trimmedStateSearch.toLowerCase()
                                      ? "opacity-100"
                                      : "opacity-0",
                                  )}
                                />
                                Use &ldquo;{trimmedStateSearch}&rdquo;
                              </CommandItem>
                            ) : null}
                          </CommandGroup>
                        </>
                      )}
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </Field>
            <Field label="City" htmlFor={ids.city}>
              <Popover open={cityOpen} onOpenChange={setCityOpen}>
                <PopoverTrigger
                  render={
                    <Button
                      id={ids.city}
                      type="button"
                      variant="outline"
                      role="combobox"
                      aria-expanded={cityOpen}
                      className={cn(
                        CONTROL_SIZE,
                        "w-full justify-between font-normal",
                        !form.city && "text-muted-foreground",
                      )}
                    />
                  }
                >
                  <span className="truncate">{form.city || "Select city"}</span>
                  <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                </PopoverTrigger>
                <PopoverContent align="start" className="w-(--anchor-width) p-0">
                  <Command>
                    <CommandInput
                      placeholder="Search city..."
                      value={citySearch}
                      onValueChange={setCitySearch}
                    />
                    <CommandList>
                      {isCitiesLoading ? (
                        <div className="flex items-center justify-center py-6 text-xs text-muted-foreground">
                          <Loader2 className="mr-2 size-3.5 animate-spin" />
                          Loading cities...
                        </div>
                      ) : (
                        <>
                          {cityOptions.length === 0 && !trimmedCitySearch ? (
                            <CommandEmpty>No cities found.</CommandEmpty>
                          ) : null}
                          <CommandGroup>
                            {cityOptions.map((city) => (
                              <CommandItem
                                key={city}
                                value={city}
                                onSelect={() => {
                                  setForm((f) => ({ ...f, city }));
                                  setCityOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 size-4",
                                    form.city.toLowerCase() === city.toLowerCase() ? "opacity-100" : "opacity-0",
                                  )}
                                />
                                {city}
                              </CommandItem>
                            ))}
                            {trimmedCitySearch && !hasExactCityMatch ? (
                              <CommandItem
                                value={`custom:${trimmedCitySearch}`}
                                onSelect={() => {
                                  setForm((f) => ({ ...f, city: trimmedCitySearch }));
                                  setCityOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 size-4",
                                    form.city.toLowerCase() === trimmedCitySearch.toLowerCase()
                                      ? "opacity-100"
                                      : "opacity-0",
                                  )}
                                />
                                Use &ldquo;{trimmedCitySearch}&rdquo;
                              </CommandItem>
                            ) : null}
                          </CommandGroup>
                        </>
                      )}
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </Field>
            {showHeadline && (
              <div className="sm:col-span-2">
                <Field
                  label={
                    <>
                      Headline <span className="font-normal text-muted-foreground">(on your Skill Passport)</span>
                    </>
                  }
                  htmlFor={ids.headline}
                  description={headlineHelp}
                >
                  <Input
                    id={ids.headline}
                    className={CONTROL_SIZE}
                    value={form.headline}
                    onChange={set("headline")}
                    maxLength={HEADLINE_MAX}
                    disabled={!headlineAvailable}
                    {...fieldAria(ids.headline, undefined, headlineHelp)}
                  />
                </Field>
              </div>
            )}
              </>
            )}
          </div>

          <div className="mt-5 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-lg px-5 text-sm"
              onClick={() => setForm(base)}
              disabled={!dirty || isSaving}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="h-10 rounded-lg px-5 text-sm"
              onClick={() => void save()}
              disabled={!dirty || isSaving}
            >
              {isSaving ? <Loader2 className="size-4 animate-spin" /> : "Save changes"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </>
  );
}

function InstituteProfileCard({ institute }: { institute: InstituteProfileDto }) {
  const [base, setBase] = useState({
    name: institute.name ?? "",
    shortName: institute.shortName ?? "",
    shortDescription: institute.shortDescription ?? "",
    websiteUrl: institute.websiteUrl ?? "",
    city: institute.city ?? "",
    region: institute.region ?? "",
    country: institute.country ?? "India",
    address: institute.address ?? "",
    foundedYear: institute.foundedYear ? String(institute.foundedYear) : "",
    contactEmail: institute.contactEmail ?? "",
    contactPhone: institute.contactPhone ?? "",
  });
  const [form, setForm] = useState(base);
  const [countryOpen, setCountryOpen] = useState(false);
  const [regionOpen, setRegionOpen] = useState(false);
  const [cityOpen, setCityOpen] = useState(false);
  const updateInstitute = useUpdateMyInstituteMutation();

  const countries = useMemo(() => Country.getAllCountries(), []);
  const selectedCountryObj = useMemo(
    () =>
      countries.find(
        (c) => c.name.toLowerCase() === form.country.trim().toLowerCase() || c.isoCode === form.country.trim().toUpperCase(),
      ),
    [countries, form.country],
  );
  const states = useMemo(
    () => (selectedCountryObj ? State.getStatesOfCountry(selectedCountryObj.isoCode) : []),
    [selectedCountryObj],
  );
  const selectedStateObj = useMemo(
    () =>
      states.find(
        (s) => s.name.toLowerCase() === form.region.trim().toLowerCase() || s.isoCode === form.region.trim().toUpperCase(),
      ),
    [states, form.region],
  );
  const cities = useMemo(
    () =>
      selectedCountryObj && selectedStateObj
        ? City.getCitiesOfState(selectedCountryObj.isoCode, selectedStateObj.isoCode)
        : selectedCountryObj
          ? City.getCitiesOfCountry(selectedCountryObj.isoCode) ?? []
          : [],
    [selectedCountryObj, selectedStateObj],
  );

  const dirty = (Object.keys(base) as (keyof typeof base)[]).some((k) => base[k] !== form[k]);
  const setField = (key: keyof typeof base) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error("Institute name is required.");
      return;
    }
    if (!form.city.trim()) {
      toast.error("City is required.");
      return;
    }
    const yearNum = form.foundedYear.trim() ? Number(form.foundedYear.trim()) : null;
    if (yearNum !== null && (!Number.isInteger(yearNum) || yearNum < 1000 || yearNum > new Date().getFullYear())) {
      toast.error("Enter a valid founded year.");
      return;
    }

    try {
      await updateInstitute.mutateAsync({
        name: form.name.trim(),
        shortName: form.shortName.trim() || null,
        shortDescription: form.shortDescription.trim() || null,
        websiteUrl: form.websiteUrl.trim() || null,
        city: form.city.trim(),
        region: form.region.trim() || null,
        country: form.country.trim() || "India",
        address: form.address.trim() || null,
        foundedYear: yearNum,
        contactEmail: form.contactEmail.trim() || null,
        contactPhone: form.contactPhone.trim() || null,
      });
      const saved = {
        ...form,
        name: form.name.trim(),
        shortName: form.shortName.trim(),
        shortDescription: form.shortDescription.trim(),
        websiteUrl: form.websiteUrl.trim(),
        city: form.city.trim(),
        region: form.region.trim(),
        country: form.country.trim() || "India",
        address: form.address.trim(),
        foundedYear: yearNum ? String(yearNum) : "",
        contactEmail: form.contactEmail.trim(),
        contactPhone: form.contactPhone.trim(),
      };
      setBase(saved);
      setForm(saved);
      toast.success("Institute details saved");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update institute details."));
    }
  };

  return (
    <Card className={SECTION_CARD}>
      <CardHeader>
        <CardTitle>Institute details</CardTitle>
        <CardDescription>
          Manage your institution&apos;s public profile, contact information, and location.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
          <Field label="Institute Name" htmlFor="inst-name">
            <Input id="inst-name" className={CONTROL_SIZE} value={form.name} onChange={setField("name")} maxLength={200} />
          </Field>
          <Field label="Short Name" htmlFor="inst-short-name">
            <Input id="inst-short-name" className={CONTROL_SIZE} value={form.shortName} onChange={setField("shortName")} maxLength={60} placeholder="e.g. IKGPTU" />
          </Field>
          <Field label="Institute Code" htmlFor="inst-code">
            <Input id="inst-code" className={CONTROL_SIZE} value={institute.code ?? "—"} disabled />
          </Field>
          <Field label="Founded Year" htmlFor="inst-founded">
            <Input id="inst-founded" type="number" className={CONTROL_SIZE} value={form.foundedYear} onChange={setField("foundedYear")} placeholder="e.g. 1997" />
          </Field>
          <Field label="Contact Email" htmlFor="inst-email">
            <Input id="inst-email" type="email" className={CONTROL_SIZE} value={form.contactEmail} onChange={setField("contactEmail")} placeholder="admissions@institute.edu" />
          </Field>
          <Field label="Contact Phone" htmlFor="inst-phone">
            <Input id="inst-phone" type="tel" className={CONTROL_SIZE} value={form.contactPhone} onChange={setField("contactPhone")} maxLength={30} />
          </Field>
          <Field label="Website URL" htmlFor="inst-website">
            <Input id="inst-website" type="url" className={CONTROL_SIZE} value={form.websiteUrl} onChange={setField("websiteUrl")} placeholder="https://..." />
          </Field>
          <Field label="Country" htmlFor="inst-country">
            <Popover open={countryOpen} onOpenChange={setCountryOpen}>
              <PopoverTrigger
                render={
                  <Button
                    id="inst-country"
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={countryOpen}
                    className={cn(
                      CONTROL_SIZE,
                      "w-full justify-between font-normal",
                      !form.country && "text-muted-foreground",
                    )}
                  />
                }
              >
                <span className="truncate">{form.country || "Select country"}</span>
                <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
              </PopoverTrigger>
              <PopoverContent align="start" className="w-72 p-0">
                <Command>
                  <CommandInput placeholder="Search country..." />
                  <CommandList>
                    <CommandEmpty>No country found.</CommandEmpty>
                    <CommandGroup>
                      {countries.map((c) => (
                        <CommandItem
                          key={c.isoCode}
                          value={c.name}
                          onSelect={() => {
                            setForm((prev) => ({
                              ...prev,
                              country: c.name,
                              region: prev.country.toLowerCase() === c.name.toLowerCase() ? prev.region : "",
                              city: prev.country.toLowerCase() === c.name.toLowerCase() ? prev.city : "",
                            }));
                            setCountryOpen(false);
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 size-4",
                              form.country.toLowerCase() === c.name.toLowerCase() ? "opacity-100" : "opacity-0",
                            )}
                          />
                          {c.name}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </Field>
          <Field label="State / Region" htmlFor="inst-region">
            <Popover open={regionOpen} onOpenChange={setRegionOpen}>
              <PopoverTrigger
                render={
                  <Button
                    id="inst-region"
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={regionOpen}
                    className={cn(
                      CONTROL_SIZE,
                      "w-full justify-between font-normal",
                      !form.region && "text-muted-foreground",
                    )}
                  />
                }
              >
                <span className="truncate">{form.region || "Select state / region"}</span>
                <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
              </PopoverTrigger>
              <PopoverContent align="start" className="w-72 p-0">
                <Command>
                  <CommandInput placeholder="Search state / region..." />
                  <CommandList>
                    <CommandEmpty>No state found.</CommandEmpty>
                    <CommandGroup>
                      {states.map((s) => (
                        <CommandItem
                          key={s.isoCode}
                          value={s.name}
                          onSelect={() => {
                            setForm((prev) => ({
                              ...prev,
                              region: s.name,
                              city: prev.region.toLowerCase() === s.name.toLowerCase() ? prev.city : "",
                            }));
                            setRegionOpen(false);
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 size-4",
                              form.region.toLowerCase() === s.name.toLowerCase() ? "opacity-100" : "opacity-0",
                            )}
                          />
                          {s.name}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </Field>
          <Field label="City" htmlFor="inst-city">
            <Popover open={cityOpen} onOpenChange={setCityOpen}>
              <PopoverTrigger
                render={
                  <Button
                    id="inst-city"
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={cityOpen}
                    className={cn(
                      CONTROL_SIZE,
                      "w-full justify-between font-normal",
                      !form.city && "text-muted-foreground",
                    )}
                  />
                }
              >
                <span className="truncate">{form.city || "Select city"}</span>
                <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
              </PopoverTrigger>
              <PopoverContent align="start" className="w-72 p-0">
                <Command>
                  <CommandInput placeholder="Search city..." />
                  <CommandList>
                    <CommandEmpty>No city found.</CommandEmpty>
                    <CommandGroup>
                      {cities.map((c, idx) => (
                        <CommandItem
                          key={`${c.name}-${c.stateCode}-${idx}`}
                          value={c.name}
                          onSelect={() => {
                            setForm((prev) => ({ ...prev, city: c.name }));
                            setCityOpen(false);
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 size-4",
                              form.city.toLowerCase() === c.name.toLowerCase() ? "opacity-100" : "opacity-0",
                            )}
                          />
                          {c.name}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </Field>
          <Field label="Address" htmlFor="inst-address" className="sm:col-span-2">
            <Input id="inst-address" className={CONTROL_SIZE} value={form.address} onChange={setField("address")} maxLength={300} />
          </Field>
          <Field label="About Institute" htmlFor="inst-desc" className="sm:col-span-2">
            <Textarea id="inst-desc" rows={3} value={form.shortDescription} onChange={setField("shortDescription")} maxLength={1000} />
          </Field>
        </div>

        <div className="flex justify-end pt-2">
          <Button type="button" onClick={handleSave} disabled={!dirty || updateInstitute.isPending}>
            {updateInstitute.isPending ? "Saving..." : "Save institute details"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function PortalProfileSection() {
  const profile = useMyProfile();

  if (profile.isPending) return <SettingsSectionSkeleton />;
  if (profile.isError || !profile.data) {
    return <QueryErrorState what="your profile" onRetry={() => profile.refetch()} isRetrying={profile.isFetching} />;
  }

  return (
    <div className="flex flex-col gap-5">
      <ProfileForm
        key={profile.data.id}
        profile={profile.data}
        headline=""
        headlineAvailable={false}
        showHeadline={false}
        portalMode
      />
      {profile.data.institute && (
        <InstituteProfileCard key={profile.data.institute.id} institute={profile.data.institute} />
      )}
    </div>
  );
}

export function ProfileSection() {
  const profile = useMyProfile();
  const passport = useMySkillPassport();
  const onboarding = useOnboardingProfile();

  if (profile.isPending || passport.isPending) return <SettingsSectionSkeleton />;
  if (profile.isError || !profile.data) {
    return <QueryErrorState what="your profile" onRetry={() => profile.refetch()} isRetrying={profile.isFetching} />;
  }

  // A learner without a passport gets a 404 here; that just means "no headline yet", not a page error.
  const passportNotFound = passport.isError && passport.error instanceof ApiError && passport.error.status === 404;
  if (passport.isError && !passportNotFound) {
    return (
      <QueryErrorState
        what="your Skill Passport details"
        description={getErrorMessage(passport.error)}
        onRetry={() => void passport.refetch()}
        isRetrying={passport.isFetching}
      />
    );
  }
  const headlineAvailable = !passportNotFound && Boolean(passport.data);

  return (
    <div className="flex flex-col gap-5">
      <ProfileForm
        key={`${profile.data.id}:${passport.data?.titleBadge ?? ""}`}
        profile={profile.data}
        headline={passport.data?.titleBadge ?? ""}
        headlineAvailable={headlineAvailable}
      />
      <CampusCard onboarding={onboarding.data} />
    </div>
  );
}
