"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm, useWatch, type Control, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { FluidArrowRight } from "@/components/ui/fluid-arrow";
import { applyApiFieldErrors } from "@/components/form/api-field-errors";
import { Field, fieldAria } from "@/components/form/field";
import { SelectField, TextField } from "@/components/form/text-field";
import { ImageUploadInput } from "@/components/shared/image-upload-input";
import { QueryErrorState } from "@/components/shared/query-error-state";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useCityOptions, useStateOptions } from "@/features/account/data/queries";
import { ADMIN_INSTITUTES_PATH, adminInstitutePath } from "@/lib/routes";
import { getErrorMessage } from "@/services/errors";
import type {
  AdminInstituteDetailDto,
  CreateAdminInstituteResultDto,
  InstituteDetailsPayload,
} from "@/services/admin-institutes-api";
import { uploadInstituteLogo, useCreateAdminInstitute, useUpdateAdminInstitute } from "../data/mutations";
import { useAdminInstitute } from "../data/queries";
import {
  blankToNull,
  createInstituteSchema,
  EMPTY_ADMIN,
  EXPIRY_OPTIONS,
  instituteDetailsSchema,
  toExpiryDays,
  type CreateInstituteValues,
  type InstituteDetailsValues,
} from "../schemas/institute";
import { InvitationSentModal } from "./invitation-sent-modal";

const COUNTRY_OPTIONS = [{ value: "India", label: "India" }];
const MAX_ADMINS = 5;

const DETAIL_FIELDS = ["name", "shortName", "code", "country", "state", "city", "aliases", "logoUrl"] as const;

function toPayload(values: InstituteDetailsValues): InstituteDetailsPayload {
  return {
    name: values.name.trim(),
    shortName: blankToNull(values.shortName),
    code: values.code.trim().toUpperCase(),
    country: values.country,
    state: values.state,
    city: values.city,
    aliases: blankToNull(values.aliases),
    logoUrl: blankToNull(values.logoUrl),
  };
}

/** `/admin/institutes/new` — register the institute and, optionally, invite who runs it. */
export function CreateInstitutePage() {
  return <InstituteForm mode="create" />;
}

/** `/admin/institutes/[id]/edit` — the details section alone; admins are managed on the institute's page. */
export function EditInstitutePage({ id }: { id: string }) {
  const { data, isLoading, isError, error, refetch, isRefetching } = useAdminInstitute(id);
  if (isLoading) return <InstituteFormSkeleton />;
  if (isError || !data) {
    return <QueryErrorState what="this institute" description={getErrorMessage(error, "")} onRetry={() => refetch()}
      isRetrying={isRefetching} />;
  }
  return <InstituteForm mode="edit" institute={data} />;
}

function InstituteFormSkeleton() {
  return (
    <SkeletonScreen label="Loading institute" className="flex flex-col gap-5 pt-2">
      <Skeleton className="h-9 w-72 rounded-lg" />
      <Skeleton className="h-[480px] rounded-2xl" />
    </SkeletonScreen>
  );
}

type FormProps = { mode: "create"; institute?: never } | { mode: "edit"; institute: AdminInstituteDetailDto };

function InstituteForm({ mode, institute }: FormProps) {
  const router = useRouter();
  const isCreate = mode === "create";
  const create = useCreateAdminInstitute();
  const update = useUpdateAdminInstitute(institute?.id ?? "");
  const [created, setCreated] = useState<CreateAdminInstituteResultDto | null>(null);
  const [logoBusy, setLogoBusy] = useState(false);
  const logoId = useId();

  const form = useForm<CreateInstituteValues>({
    // Edit validates the details alone; the invite fields stay at their defaults and are never sent.
    resolver: (isCreate ? zodResolver(createInstituteSchema) : zodResolver(instituteDetailsSchema)) as Resolver<CreateInstituteValues>,
    defaultValues: {
      name: institute?.name ?? "",
      shortName: institute?.shortName ?? "",
      code: institute?.code ?? "",
      country: institute?.country ?? "India",
      state: institute?.state ?? "",
      city: institute?.city ?? "",
      aliases: institute?.aliases ?? "",
      logoUrl: institute?.logoUrl ?? "",
      inviteNow: isCreate,
      admins: isCreate ? [{ ...EMPTY_ADMIN }] : [],
      personalNote: "",
      expiresInDays: "7",
    },
  });

  const admins = useFieldArray({ control: form.control, name: "admins" });
  const [state, inviteNow, logoUrl, name] = useWatch({ control: form.control, name: ["state", "inviteNow", "logoUrl", "name"] });

  const states = useStateOptions();
  const cities = useCityOptions(state, Boolean(state));

  // A changed state invalidates the city; the first render (an edit's saved state) does not.
  const previousState = useRef(state);
  useEffect(() => {
    if (previousState.current !== state) {
      previousState.current = state;
      form.setValue("city", "");
    }
  }, [state, form]);

  const stateOptions = useMemo(() => withCurrent(states.data ?? [], institute?.state), [states.data, institute?.state]);
  const cityOptions = useMemo(
    () => withCurrent(cities.data ?? [], state === institute?.state ? institute?.city : undefined),
    [cities.data, state, institute?.state, institute?.city],
  );

  const busy = create.isPending || update.isPending || logoBusy;

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (isCreate) {
        const res = await create.mutateAsync({
          ...toPayload(values),
          admins: values.inviteNow
            ? values.admins.map((a) => ({ fullName: a.fullName.trim(), email: a.email.trim(), phone: blankToNull(a.phone) }))
            : [],
          personalNote: values.inviteNow ? blankToNull(values.personalNote) : null,
          expiresInDays: toExpiryDays(values.expiresInDays),
        });
        if (res.data) setCreated(res.data);
      } else {
        await update.mutateAsync(toPayload(values));
        toast.success("Institute updated");
        router.push(adminInstitutePath(institute.id));
      }
    } catch (err) {
      applyApiFieldErrors(err, form.setError, DETAIL_FIELDS);
      toast.error(getErrorMessage(err, isCreate ? "Couldn't create the institute." : "Couldn't save your changes."));
    }
  });

  const cancelHref = isCreate ? ADMIN_INSTITUTES_PATH : adminInstitutePath(institute.id);
  const logoError = form.formState.errors.logoUrl?.message;

  return (
    <div className="flex flex-col gap-6 pt-2">
      <div className="flex flex-col gap-2">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href={ADMIN_INSTITUTES_PATH} />}>Institutes</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            {!isCreate && (
              <>
                <BreadcrumbItem>
                  <BreadcrumbLink render={<Link href={adminInstitutePath(institute.id)} />}>{institute.name}</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
              </>
            )}
            <BreadcrumbItem>
              <BreadcrumbPage>{isCreate ? "Add institute" : "Edit details"}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">
          {isCreate ? "Add a new institute" : `Edit ${institute.name}`}
        </h1>
        {isCreate && (
          <p className="max-w-2xl text-sm text-muted-foreground">
            Register the institute, then invite the person who will administer it. They get their own campus login on SkillOS.
          </p>
        )}
      </div>

      <div className={isCreate ? "grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]" : "grid grid-cols-1 gap-6"}>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
          <Card className="gap-5 rounded-2xl p-5 sm:p-6">
            <SectionHeading step={1} title="Institute details" description="How the institute appears to students and in reports." />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField form={form} name="name" label="Institute name" required className="sm:col-span-2" />
              <TextField form={form} name="shortName" label="Short name" optional
                description="Shown in the sidebar and on badges." />
              <TextField form={form} name="code" label="Institute code" required inputClassName="font-mono uppercase"
                placeholder="e.g. KCE-PB07" description="Unique. Used in exports and invite links." />
              <SelectField form={form} name="country" label="Country" required options={COUNTRY_OPTIONS} placeholder="Choose a country" />
              <SelectField form={form} name="state" label="State" required options={stateOptions}
                placeholder={states.isLoading ? "Loading states…" : "Choose a state"} disabled={states.isLoading} />
              <SelectField form={form} name="city" label="City" required options={cityOptions}
                placeholder={!state ? "Choose a state first" : cities.isLoading ? "Loading cities…" : "Choose a city"}
                disabled={!state || cities.isLoading} />
              <TextField form={form} name="aliases" label="Also known as" optional placeholder="e.g. KCE, Kaveri Engineering"
                description="Comma-separated. Helps students find it at signup." />
              <Field label="Institute logo" htmlFor={logoId} optional error={logoError}
                description="PNG, JPG or WebP, up to 2 MB. Square works best." className="sm:col-span-2">
                <ImageUploadInput
                  id={logoId}
                  value={logoUrl}
                  onChange={(url) => form.setValue("logoUrl", url, { shouldDirty: true, shouldValidate: true })}
                  upload={uploadInstituteLogo}
                  accept="image/png,image/jpeg,image/webp"
                  onBusyChange={setLogoBusy}
                  invalid={Boolean(logoError)}
                  describedBy={fieldAria(logoId, logoError, true)["aria-describedby"]}
                  cropTitle="Crop the logo"
                  fallbackLabel="LOGO"
                />
              </Field>
            </div>
          </Card>

          {isCreate && (
            <Card className="gap-5 rounded-2xl p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <SectionHeading step={2} title="Invite institute admin" description="They set their own password from the invite email." />
                <div className="flex items-center gap-2">
                  <Switch id="invite-now" checked={inviteNow}
                    onCheckedChange={(checked) => {
                      form.setValue("inviteNow", checked);
                      // Hidden rows would still be validated, so an "off" switch carries no admins at all.
                      admins.replace(checked ? [{ ...EMPTY_ADMIN }] : []);
                    }} />
                  <Label htmlFor="invite-now" className="cursor-pointer text-sm font-semibold">Send invite now</Label>
                </div>
              </div>

              {inviteNow ? (
                <>
                  {admins.fields.map((field, index) => (
                    <div key={field.id} className="flex flex-col gap-4 rounded-xl border border-border p-4">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold">Admin {index + 1}</p>
                        {admins.fields.length > 1 && (
                          <Button type="button" variant="ghost" size="sm" onClick={() => admins.remove(index)}
                            aria-label={`Remove admin ${index + 1}`}>
                            <Trash2 aria-hidden="true" className="size-4" />
                          </Button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <TextField form={form} name={`admins.${index}.fullName`} label="Full name" required autoComplete="off" />
                        <TextField form={form} name={`admins.${index}.email`} label="Work email" required type="email"
                          autoComplete="off" description="Use the institute's domain. The invite goes here." />
                        <TextField form={form} name={`admins.${index}.phone`} label="Phone" optional type="tel"
                          placeholder="+91 98xxx xxxxx" />
                        <Field label="Role" htmlFor={`admin-role-${index}`} description="Scoped to this institute only.">
                          <p id={`admin-role-${index}`} className="flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-1.5 text-sm font-medium">
                            <ShieldCheck aria-hidden="true" className="size-4 text-brand" />
                            Institute Administrator
                          </p>
                        </Field>
                      </div>
                    </div>
                  ))}

                  {admins.fields.length < MAX_ADMINS && (
                    <Button type="button" variant="outline" className="h-10 self-start rounded-full px-5 text-[15px] font-semibold"
                      onClick={() => admins.append({ ...EMPTY_ADMIN })}>
                      <Plus aria-hidden="true" className="size-4" />
                      Add another admin
                    </Button>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <TextField form={form} name="personalNote" label="Personal note" optional multiline rows={3}
                      className="sm:col-span-2" description="Added to the invite email." />
                    <SelectField form={form} name="expiresInDays" label="Invite expires after" options={EXPIRY_OPTIONS}
                      placeholder="Choose…" className="sm:max-w-[180px]" />
                  </div>
                </>
              ) : (
                <p className="rounded-xl bg-muted/60 p-4 text-sm text-muted-foreground">
                  The institute will be created with no admin. You can invite one later from its page; until then it
                  shows as <strong className="text-foreground">No admin yet</strong>.
                </p>
              )}
            </Card>
          )}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="outline" nativeButton={false} render={<Link href={cancelHref} />}
              className="h-10 rounded-full px-6 text-[15px] font-semibold">Cancel</Button>
            <Button type="submit" disabled={busy} className="group h-10 rounded-full px-6 text-[15px] font-semibold">
              {(create.isPending || update.isPending) && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
              {!isCreate ? "Save changes" : inviteNow ? "Create institute & send invite" : "Create institute"}
              {isCreate && <FluidArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-1" />}
            </Button>
          </div>
        </form>

        {isCreate && (
          <aside className="flex flex-col gap-4 lg:sticky lg:top-4 lg:self-start">
            <Card className="gap-3 rounded-2xl p-5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">What happens next</h2>
              <ol className="flex flex-col gap-2.5 text-sm">
                {[
                  ["Institute is created", "and appears in your list right away."],
                  ["Admin gets an email", "with a single-use link to set a password."],
                  ["They sign in to the institute portal", "and manage students, programmes and contests for this campus."],
                ].map(([lead, rest], i) => (
                  <li key={lead} className="flex items-center gap-3 rounded-xl border border-border/70 bg-muted/25 p-3">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand">{i + 1}</span>
                    <span className="leading-snug"><strong>{lead}</strong> {rest}</span>
                  </li>
                ))}
              </ol>
            </Card>
            {inviteNow && <InvitePreview control={form.control} instituteName={name} />}
          </aside>
        )}
      </div>

      {created && (
        <InvitationSentModal
          open
          onOpenChange={(open) => { if (!open) router.push(adminInstitutePath(created.id)); }}
          institute={created}
          invitations={created.invitations}
          justCreated
        />
      )}
    </div>
  );
}

/** A rough preview of the invitation email for the first admin — what they'll see, not the exact HTML. */
function InvitePreview({ control, instituteName }: { control: Control<CreateInstituteValues>; instituteName: string }) {
  const [firstAdmin, note, days] = useWatch({ control, name: ["admins.0", "personalNote", "expiresInDays"] });
  return (
    <Card className="gap-3 rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">Invite email preview</h2>
        <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">Email</span>
      </div>
      <div className="flex flex-col gap-2 rounded-xl border border-border/70 bg-muted/25 p-4 text-sm">
        <span className="text-xs text-muted-foreground">To: {firstAdmin?.email || "their work email"}</span>
        <span className="font-semibold">You&apos;re invited to run {instituteName || "your institute"} on SkillOS</span>
        <span className="whitespace-pre-line text-muted-foreground">
          {note || `Hello ${firstAdmin?.fullName || "there"}, you have been invited to administer ${instituteName || "this institute"}.`}
        </span>
        <span className="mt-1 self-start rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white">Accept invitation</span>
        <span className="text-xs text-muted-foreground">This link expires in {days} days.</span>
      </div>
    </Card>
  );
}

function SectionHeading({ step, title, description }: { step: number; title: string; description: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">{step}</span>
      <div>
        <h2 className="text-base font-semibold leading-snug">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

/** The API's list, plus a saved value it no longer offers, so an edit never silently loses it. */
function withCurrent(values: string[], current: string | null | undefined) {
  const list = current && !values.some((v) => v.toLowerCase() === current.toLowerCase()) ? [current, ...values] : values;
  return list.map((v) => ({ value: v, label: v }));
}
