"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Alert, Badge, Button, CategoryTabs, EmptyState, Input, Select, Spinner, Textarea } from "@/components/ui";
import { FieldSelect } from "@/components/FieldSelect";
import { SelectItem } from "@/components/ui/select";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { TABLE, THEAD_ROW, TH, TR, TD, CELL, CELL_FIRST, CELL_LAST } from "@/components/Table";
import { api } from "@/lib/api";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { toast } from "sonner";
import { userMessage } from "@/lib/errors";

type GymForm = {
  id: string; form_key: string; title: string; form_type: "waiver" | "health";
  version: number; body: string; active: boolean; created_at: string;
};
type FormOption = Pick<GymForm, "id" | "title" | "form_type" | "version">;
type Member = { member_id: string; member_name: string | null; member_email: string };
type Acceptance = {
  id: string; member_id: string; form_title: string; form_type: string; form_version: number;
  signed_by_name: string; recorded_at: string; collected_by: string; evidence_filename: string;
};

const errorMessage = (e: unknown) => userMessage(e, "Could not load forms.");

export default function FormsPage() {
  const user = useCurrentUser();
  const role = user?.role ?? "";
  const canManage = role === "owner" || role === "manager";
  const canCollect = ["owner", "manager", "front_desk", "trainer"].includes(role);
  const [forms, setForms] = useState<GymForm[]>([]);
  const [options, setOptions] = useState<FormOption[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [memberId, setMemberId] = useState("");
  const [acceptances, setAcceptances] = useState<Acceptance[]>([]);
  const [title, setTitle] = useState("");
  const [formType, setFormType] = useState<"waiver" | "health">("waiver");
  const [body, setBody] = useState("");
  const [editing, setEditing] = useState<GymForm | null>(null);
  const [formId, setFormId] = useState("");
  const [signer, setSigner] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [tab, setTab] = useState<"forms" | "records">("forms");

  const load = useCallback(async () => {
    try {
      const [activeForms, visibleOptions] = await Promise.all([
        canManage ? api.get<GymForm[]>("/gym-forms/forms") : Promise.resolve([]),
        api.get<FormOption[]>("/gym-forms/collection-forms"),
      ]);
      setForms(activeForms);
      setOptions(visibleOptions);
      setFormId((current) => visibleOptions.some((form) => form.id === current) ? current : visibleOptions[0]?.id ?? "");
      const roster = role === "trainer"
        ? await api.get<Member[]>("/members/assigned-to-me")
        : await api.get<Member[]>("/attendance/roster");
      setMembers(roster);
      setError("");
    } catch (e) { setError(errorMessage(e)); }
  }, [canManage, role]);

  useEffect(() => {
    if (!role) return;
    async function loadInitialData() { await load(); }
    void loadInitialData();
  }, [load, role]);
  useEffect(() => {
    if (!canManage || !memberId) return;
    api.get<Acceptance[]>(`/gym-forms/members/${memberId}/acceptances`)
      .then(setAcceptances).catch((e) => setError(errorMessage(e)));
  }, [canManage, memberId]);

  const activeForms = forms.filter((form) => form.active);

  function beginEdit(form: GymForm) {
    setEditing(form); setTitle(form.title); setFormType(form.form_type); setBody(form.body);
  }

  async function saveForm(): Promise<boolean> {
    setBusy(true); setError("");
    try {
      const saved = editing
        ? await api.post<GymForm>(`/gym-forms/forms/${editing.id}/versions`, { title, form_type: formType, body })
        : await api.post<GymForm>("/gym-forms/forms", { title, form_type: formType, body });
      setForms((old) => [saved, ...old.map((form) => form.id === editing?.id ? { ...form, active: false } : form)]);
      setOptions((old) => [saved, ...old.filter((form) => form.id !== editing?.id)]);
      setFormId(saved.id); setEditing(null); setTitle(""); setBody("");
      toast.success(editing ? "New version published." : "Form created.");
      return true;
    } catch (e) { setError(errorMessage(e)); return false; }
    finally { setBusy(false); }
  }

  async function archive(form: GymForm) {
    setBusy(true); setError("");
    try {
      const updated = await api.post<GymForm>(`/gym-forms/forms/${form.id}/archive`);
      setForms((old) => old.map((item) => item.id === updated.id ? updated : item));
      setOptions((old) => old.filter((item) => item.id !== updated.id));
      if (formId === updated.id) setFormId("");
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }

  async function recordAcceptance(event: React.FormEvent<HTMLFormElement>): Promise<boolean> {
    event.preventDefault();
    if (!file || !memberId || !formId) { setError("Choose a member, active form, and signed file."); return false; }
    const data = new FormData(); data.set("form_id", formId); data.set("signed_by_name", signer); data.set("file", file);
    setBusy(true); setError("");
    try {
      await api.post(`/gym-forms/members/${memberId}/acceptances`, data);
      setSigner(""); setFile(null); setFileInputKey((key) => key + 1);
      if (canManage) setAcceptances(await api.get<Acceptance[]>(`/gym-forms/members/${memberId}/acceptances`));
      toast.success("Signed record saved.");
      return true;
    } catch (e) { setError(errorMessage(e)); return false; }
    finally { setBusy(false); }
  }

  if (!user) return <Spinner label="Loading forms..." />;
  if (!canCollect) return <Alert inline>You do not have access to member forms.</Alert>;

  const selectedMember = members.find((member) => member.member_id === memberId);
  const resetEditor = () => { setEditing(null); setTitle(""); setBody(""); setFormType("waiver"); };

  return (
    <>
      <PageHeader
        title="Waivers & forms"
        subtitle="Manage gym-authored forms and record signed copies collected by staff."
        action={<div className="flex items-center gap-2">
          <Button variant="secondary" onClick={() => setRecording(true)} disabled={!options.length} title={options.length ? undefined : "Create a form first"}>Record signed copy</Button>
          {canManage && <Button onClick={() => { resetEditor(); setEditorOpen(true); }}>+ New form</Button>}
        </div>}
      />
      {error && <div className="mb-5"><Alert>{error}</Alert></div>}

      {canManage && <CategoryTabs
        variant="underline"
        className="mb-5"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "forms", label: "Forms", count: activeForms.length },
          { value: "records", label: "Signed records" },
        ]}
      />}

      {canManage && tab === "forms" && <section>
        {activeForms.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border px-6 py-10 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-soft text-violet">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>
            </span>
            <div>
              <p className="text-sm font-medium text-foreground">No forms yet</p>
              <p className="mt-1 max-w-sm text-xs leading-5 text-muted-foreground">Add your gym’s waiver or health form. Members sign it on paper and staff upload the signed copy here.</p>
            </div>
            <Button onClick={() => { resetEditor(); setEditorOpen(true); }}>+ New form</Button>
          </div>
        ) : (
          <div className="overflow-x-auto"><table className={TABLE}>
            <thead><tr className={THEAD_ROW}>
              <th className={`${TH} ${CELL_FIRST}`}>Form</th>
              <th className={`${TH} ${CELL}`}>Type</th>
              <th className={`${TH} ${CELL}`}>Version</th>
              <th className={`${TH} ${CELL}`}>Created</th>
              <th className={`${TH} ${CELL_LAST} text-right`}>Actions</th>
            </tr></thead>
            <tbody>{activeForms.map((form) => <tr key={form.id} className={TR}>
              <td className={`${TD} ${CELL_FIRST} py-2.5 text-[13px] font-medium`}>{form.title}</td>
              <td className={`${TD} ${CELL} py-2.5`}><Badge tone={form.form_type === "health" ? "info" : "neutral"} size="sm">{form.form_type === "health" ? "Health form" : "Waiver"}</Badge></td>
              <td className={`${TD} ${CELL} py-2.5 text-[12px] tabular-nums`}>v{form.version}</td>
              <td className={`${TD} ${CELL} py-2.5 text-[12px] text-muted-foreground`}>{new Date(form.created_at).toLocaleDateString()}</td>
              <td className={`${TD} ${CELL_LAST} py-2`}>
                <div className="flex items-center justify-end gap-1">
                  <button type="button" className={ROW_ACTION} onClick={() => { beginEdit(form); setEditorOpen(true); }}>New version</button>
                  <button type="button" className={`${ROW_ACTION} hover:bg-danger-bg hover:text-danger`} disabled={busy} onClick={() => void archive(form)}>Archive</button>
                </div>
              </td>
            </tr>)}</tbody>
          </table></div>
        )}
        {activeForms.length > 0 && <p className="mt-3 text-xs text-muted-foreground">Editing a form publishes a new version; signed copies keep the version that was signed.</p>}
      </section>}

      {canManage && tab === "records" && <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">Pick a member to see the signed copies on file.</p>
          <div className="w-full sm:w-80">
            <Select size="sm" value={memberId} onChange={(e) => { setAcceptances([]); setMemberId(e.target.value); }}>
              <option value="">Choose a member</option>
              {members.map((member) => <option key={member.member_id} value={member.member_id}>{`${member.member_name ?? member.member_email} · ${member.member_email}`}</option>)}
            </Select>
          </div>
        </div>
        {!memberId ? (
          <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">Choose a member to see their signed forms.</p>
        ) : acceptances.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">No signed forms recorded for {selectedMember?.member_name ?? "this member"}.</p>
        ) : (
          <div className="overflow-x-auto"><table className={TABLE}>
            <thead><tr className={THEAD_ROW}>
              <th className={`${TH} ${CELL_FIRST}`}>Form</th>
              <th className={`${TH} ${CELL}`}>Signed by</th>
              <th className={`${TH} ${CELL}`}>Recorded</th>
              <th className={`${TH} ${CELL_LAST} text-right`}>File</th>
            </tr></thead>
            <tbody>{acceptances.map((record) => <tr key={record.id} className={TR}>
              <td className={`${TD} ${CELL_FIRST} py-2.5 text-[13px] font-medium`}>{record.form_title} <span className="ml-1 text-xs font-normal text-muted-foreground">v{record.form_version}</span></td>
              <td className={`${TD} ${CELL} py-2.5 text-[12px]`}>{record.signed_by_name}</td>
              <td className={`${TD} ${CELL} py-2.5 text-[12px] text-muted-foreground`}>{new Date(record.recorded_at).toLocaleString()}</td>
              <td className={`${TD} ${CELL_LAST} py-2 text-right`}><a className={ROW_ACTION} href={`/api/download/gym-forms/acceptances/${record.id}/evidence`}>Review file ↗</a></td>
            </tr>)}</tbody>
          </table></div>
        )}
      </section>}

      {!canManage && <EmptyState title="Record signed copies" hint="Upload a scan or photo of a signed waiver or health form collected at the desk." action={<Button onClick={() => setRecording(true)} disabled={!options.length}>Record signed copy</Button>} />}

      <p className="mt-10 text-[11px] text-muted-foreground/80">Form records support staff administration; they do not certify legal validity or replace professional medical review.</p>

      <Sheet open={editorOpen} onOpenChange={(open) => { setEditorOpen(open); if (!open) resetEditor(); }}>
        <SheetContent className="[--sheet-max-w:560px]">
          <SheetHeader>
            <SheetTitle>{editing ? `New version of ${editing.title}` : "New form"}</SheetTitle>
            <SheetDescription>Use gym-approved wording. Zcron does not provide legal or medical templates.</SheetDescription>
          </SheetHeader>
          <SheetBody className="space-y-4">
            <Input label="Form title" labelVariant="sentence" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} placeholder="e.g. Liability waiver" hint={title.length > 0 && title.trim().length < 2 ? "Title needs at least 2 characters." : undefined} />
            <FieldSelect label="Type" value={formType} onChange={(value) => setFormType(value as "waiver" | "health")}>
              <SelectItem value="waiver">Waiver</SelectItem>
              <SelectItem value="health">Health form</SelectItem>
            </FieldSelect>
            <div>
              <Textarea label="Form text" labelVariant="sentence" className="min-h-64" value={body} onChange={(e) => setBody(e.target.value)} minLength={20} maxLength={20000} placeholder="Paste the full wording members will sign (at least 20 characters)." />
              {/* The create button stays disabled until both minimums are met;
                  say so instead of leaving a silently greyed-out button. */}
              <p className={`mt-1.5 text-xs ${body.trim().length >= 20 ? "text-muted-foreground" : "text-warning"}`}>
                {body.trim().length >= 20
                  ? `${body.trim().length.toLocaleString()} characters`
                  : `Form text needs at least 20 characters — ${20 - body.trim().length} more to go.`}
              </p>
            </div>
          </SheetBody>
          <SheetFooter>
            <Button variant="secondary" onClick={() => setEditorOpen(false)}>Cancel</Button>
            <Button loading={busy} disabled={title.trim().length < 2 || body.trim().length < 20} onClick={() => void saveForm().then((ok) => { if (ok) setEditorOpen(false); })}>{editing ? "Publish new version" : "Create form"}</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <Sheet open={recording} onOpenChange={setRecording}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Record a signed copy</SheetTitle>
            <SheetDescription>Upload a scan or photo collected by staff. Signed evidence is visible to owners and managers only.</SheetDescription>
          </SheetHeader>
          <form className="flex min-h-0 flex-1 flex-col" onSubmit={(e) => void recordAcceptance(e).then((ok) => { if (ok) setRecording(false); })}>
            <SheetBody className="space-y-4">
              <FieldSelect label="Member" value={memberId} onChange={(value) => { setAcceptances([]); setMemberId(value); }} placeholder="Choose a member">
                {members.map((member) => <SelectItem key={member.member_id} value={member.member_id}>{`${member.member_name ?? member.member_email} · ${member.member_email}`}</SelectItem>)}
              </FieldSelect>
              <FieldSelect label="Form" value={formId} onChange={setFormId} placeholder="Choose a form">
                {options.map((form) => <SelectItem key={form.id} value={form.id}>{`${form.title} · v${form.version}`}</SelectItem>)}
              </FieldSelect>
              <Input label="Name on signed document" labelVariant="sentence" value={signer} onChange={(e) => setSigner(e.target.value)} minLength={2} maxLength={160} required />
              <label className="block">
                <span className="mb-1.5 block text-[13px] font-medium text-foreground">Signed document</span>
                <input key={fileInputKey} name="signed-file" className="block w-full rounded-md border border-dashed border-foreground/20 p-3 text-sm text-muted-foreground file:mr-3 file:h-8 file:rounded-md file:border-0 file:bg-violet-soft file:px-3 file:text-xs file:font-medium file:text-violet" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" required onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                <span className="mt-1.5 block text-xs text-muted-foreground">PDF, PNG, JPEG or WebP up to 10 MB. The form version and wording are kept with the record.</span>
              </label>
            </SheetBody>
            <SheetFooter>
              <Button type="button" variant="secondary" onClick={() => setRecording(false)}>Cancel</Button>
              <Button type="submit" loading={busy} disabled={!options.length || !members.length || !memberId || !formId}>Save signed record</Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </>
  );
}

const ROW_ACTION =
  "inline-flex h-7 items-center rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground disabled:pointer-events-none disabled:opacity-50";
