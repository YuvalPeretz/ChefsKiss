import { MinusCircleOutlined, PlusOutlined } from "@ant-design/icons";
import { useQueryClient } from "@tanstack/react-query";
import { Button, Divider, Form, Grid, Input, Modal, Select, Space, Typography, message } from "antd";
import { doc, setDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import useDB from "../../hooks/useDB";
import type { PublicUserProfile } from "../../hooks/usePublicUserProfile";
import { queryKeys } from "../../lib/queryKeys";
import type { ProfileSocialLink, UserProfileDoc } from "../../utils/auth.types";
import { normalizeForSearch } from "../../utils/recipeSearchIndex";
import { buildUserProfileSearchPrefixes } from "../../utils/userProfileSearch";

type ProfileEditModalProps = {
  open: boolean;
  onClose: () => void;
  ownerId: string;
  initialProfile: PublicUserProfile | null;
  onSaved: () => void;
};

type FormValues = {
  displayName: string;
  avatarUrl: string;
  tagline: string;
  about: string;
  websiteUrl: string;
  focusTags: string[];
  alsoKnownAs: string[];
  socialLinks: { label: string; url: string }[];
};

function normalizeHttpUrl(raw: string): string | null {
  const t = raw.trim();
  if (!t) return null;
  try {
    const withProto = /^https?:\/\//i.test(t) ? t : `https://${t}`;
    const u = new URL(withProto);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return u.toString();
  } catch {
    return null;
  }
}

export default function ProfileEditModal({
  open,
  onClose,
  ownerId,
  initialProfile,
  onSaved,
}: ProfileEditModalProps) {
  const db = useDB();
  const queryClient = useQueryClient();
  const screens = Grid.useBreakpoint();
  const [form] = Form.useForm<FormValues>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      form.setFieldsValue({
        displayName: initialProfile?.displayName ?? "",
        avatarUrl: initialProfile?.avatarUrl ?? "",
        tagline: initialProfile?.tagline ?? "",
        about: initialProfile?.about ?? "",
        websiteUrl: initialProfile?.websiteUrl ?? "",
        focusTags: initialProfile?.focusTags ?? [],
        alsoKnownAs: initialProfile?.alsoKnownAs ?? [],
        socialLinks:
          initialProfile?.socialLinks && initialProfile.socialLinks.length > 0
            ? initialProfile.socialLinks.map((l) => ({ label: l.label, url: l.url }))
            : [],
      });
    }
  }, [open, initialProfile, form]);

  async function handleOk() {
    try {
      const values = await form.validateFields();
      setSaving(true);

      for (const s of values.socialLinks || []) {
        const L = (s.label || "").trim();
        const U = (s.url || "").trim();
        if (!L && !U) continue;
        if (!L || !normalizeHttpUrl(U)) {
          message.error("נא למלא שם וקישור תקינים לכל שורת רשת חברתית.");
          setSaving(false);
          return;
        }
      }

      const displayName = values.displayName.trim() || null;
      const displayNameLower = normalizeForSearch(displayName || ownerId);

      const avatarNorm = normalizeHttpUrl(values.avatarUrl);
      const websiteNorm = normalizeHttpUrl(values.websiteUrl);

      const socialLinks: ProfileSocialLink[] = (values.socialLinks || [])
        .map((s) => {
          const label = (s.label || "").trim();
          const url = normalizeHttpUrl(s.url || "");
          if (!label || !url) return null;
          return { label, url };
        })
        .filter(Boolean) as ProfileSocialLink[];

      const focusTags = (values.focusTags || [])
        .map((t) => (typeof t === "string" ? t.trim() : ""))
        .filter(Boolean)
        .slice(0, 24);

      const alsoKnownAs = (values.alsoKnownAs || [])
        .map((t) => (typeof t === "string" ? t.trim() : ""))
        .filter(Boolean)
        .slice(0, 16);

      const tagline = values.tagline.trim() || null;
      const about = values.about.trim() || null;

      const searchPrefixes = buildUserProfileSearchPrefixes({
        displayName,
        tagline,
        about,
        focusTags,
        alsoKnownAs,
        websiteUrl: websiteNorm,
        socialLinks,
      });

      const upsert: Partial<UserProfileDoc> = {
        displayName,
        displayNameLower,
        searchPrefixes,
        avatarUrl: avatarNorm,
        tagline,
        about,
        websiteUrl: websiteNorm,
        socialLinks: socialLinks.length ? socialLinks.slice(0, 5) : [],
        focusTags,
        alsoKnownAs,
      };

      await setDoc(doc(db, "users", ownerId), upsert, { merge: true });
      message.success("הפרופיל עודכן.");
      void queryClient.invalidateQueries({ queryKey: queryKeys.userProfile(ownerId) });
      onSaved();
      onClose();
    } catch (e) {
      if (e && typeof e === "object" && "errorFields" in e) return;
      message.error("עדכון הפרופיל נכשל.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title="עריכת פרופיל"
      open={open}
      onCancel={onClose}
      onOk={handleOk}
      confirmLoading={saving}
      okText="שמור"
      cancelText="ביטול"
      destroyOnClose
      width={screens.md ? 720 : "calc(100vw - 16px)"}
      style={{ top: screens.md ? undefined : 8 }}
      styles={{ body: { maxHeight: screens.md ? "70vh" : "75dvh", overflowY: "auto" } }}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 8 }} initialValues={{ socialLinks: [] }}>
        <Typography.Text strong>זהות ותצוגה</Typography.Text>
        <Form.Item
          name="displayName"
          label="שם תצוגה"
          rules={[{ max: 80, message: "עד 80 תווים" }]}
        >
          <Input placeholder="השם שיוצג בעמוד המתכונים" allowClear />
        </Form.Item>
        <Form.Item
          name="avatarUrl"
          label="תמונת פרופיל (קישור)"
          rules={[
            {
              validator: (_, v) => {
                const s = typeof v === "string" ? v.trim() : "";
                if (!s) return Promise.resolve();
                return normalizeHttpUrl(s) ? Promise.resolve() : Promise.reject(new Error("כתובת לא תקינה"));
              },
            },
          ]}
        >
          <Input placeholder="https://…" allowClear dir="ltr" />
        </Form.Item>
        <Form.Item name="tagline" label="שורת משנה" rules={[{ max: 160, message: "עד 160 תווים" }]}>
          <Input placeholder="משפט קצר על המטבח שלך" allowClear />
        </Form.Item>

        <Divider style={{ margin: "12px 0" }} />

        <Typography.Text strong>אודות וחיפוש</Typography.Text>
        <Form.Item name="about" label="אודות" rules={[{ max: 2000, message: "עד 2000 תווים" }]}>
          <Input.TextArea placeholder="ספרו למבקרים על עצמכם והמתכונים" rows={4} showCount maxLength={2000} />
        </Form.Item>
        <Form.Item name="focusTags" label="תחומי עניין (מוצגים בעמוד)">
          <Select mode="tags" placeholder="למשל: אפייה, צמחוני" tokenSeparators={[","]} />
        </Form.Item>
        <Form.Item
          name="alsoKnownAs"
          label="כינויים לחיפוש (לא מוצגים בנפרד)"
          tooltip="מילים נוספות שמחפשים אתכם — כינויים, כתיב באנגלית וכו׳"
        >
          <Select mode="tags" placeholder="הוסיפו כינויים" tokenSeparators={[","]} />
        </Form.Item>

        <Divider style={{ margin: "12px 0" }} />

        <Typography.Text strong>קישורים</Typography.Text>
        <Form.Item
          name="websiteUrl"
          label="אתר"
          rules={[
            {
              validator: (_, v) => {
                const s = typeof v === "string" ? v.trim() : "";
                if (!s) return Promise.resolve();
                return normalizeHttpUrl(s) ? Promise.resolve() : Promise.reject(new Error("כתובת לא תקינה"));
              },
            },
          ]}
        >
          <Input placeholder="https://…" allowClear dir="ltr" />
        </Form.Item>

        <Form.List name="socialLinks">
          {(fields, { add, remove }) => (
            <>
              {fields.map(({ key, name, ...rest }) => (
                <Space key={key} align="baseline" style={{ display: "flex", marginBottom: 8 }} wrap>
                  <Form.Item
                    {...rest}
                    name={[name, "label"]}
                    rules={[{ max: 40, message: "עד 40 תווים" }]}
                    style={{ marginBottom: 0 }}
                  >
                    <Input placeholder="למשל: אינסטגרם" />
                  </Form.Item>
                  <Form.Item
                    {...rest}
                    name={[name, "url"]}
                    rules={[
                      {
                        validator: (_, v) => {
                          const s = typeof v === "string" ? v.trim() : "";
                          if (!s) return Promise.resolve();
                          return normalizeHttpUrl(s)
                            ? Promise.resolve()
                            : Promise.reject(new Error("כתובת לא תקינה"));
                        },
                      },
                    ]}
                    style={{ marginBottom: 0, minWidth: 220 }}
                  >
                    <Input placeholder="https://…" dir="ltr" />
                  </Form.Item>
                  <MinusCircleOutlined onClick={() => remove(name)} />
                </Space>
              ))}
              <Form.Item>
                <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />} disabled={fields.length >= 5}>
                  הוסף קישור רשת (עד 5)
                </Button>
              </Form.Item>
            </>
          )}
        </Form.List>
      </Form>
    </Modal>
  );
}
