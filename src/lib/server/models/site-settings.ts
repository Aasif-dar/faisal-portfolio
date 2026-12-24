import { type Model, model, models, Schema, type Types } from "mongoose";

import { type ImageAsset, ImageAssetSchema, SLUG_PATTERN } from "./shared";

const AVAILABILITY = ["hidden", "available", "limited", "unavailable"] as const;
export type Availability = (typeof AVAILABILITY)[number];

export interface SocialLinkEntry {
  label: string;
  url: string;
}

export interface ServiceEntry {
  slug: string;
  title: string;
  description: string;
  /** Slug of a project that shows this service. */
  exampleProject?: string;
}

export interface ExperienceEntry {
  role: string;
  company: string;
  location?: string;
  start?: string;
  end?: string;
  description?: string;
  /** Comma-separated client names. */
  clients?: string;
}

export interface ISiteSettings {
  _id: Types.ObjectId;
  /** Always "site": there is one settings document. */
  key: "site";
  siteName: string;
  designerName: string;
  profession: string;
  tagline?: string;
  /** Default meta description for the site. */
  description?: string;
  location: { city: string; region: string; country: string; countryCode: string };
  timezone: string;
  email?: string;
  phone?: string;
  /** Digits with country code, e.g. 919876543210. */
  whatsapp?: string;
  socialLinks: SocialLinkEntry[];
  profileImage?: ImageAsset | null;
  logo?: ImageAsset | null;
  availabilityStatus: Availability;
  seoDefaults: { title?: string; description?: string; ogImage?: ImageAsset | null };
  /** Short statement about Faisal: the hero introduction. */
  introduction?: string;
  /** About-page paragraphs. */
  bio: string[];
  services: ServiceEntry[];
  /** Roles held, newest first, as ordered in the dashboard. */
  experience: ExperienceEntry[];
  /** Most projects the homepage's selected work shows. */
  selectedWorkLimit: number;
  createdAt: Date;
  updatedAt: Date;
}

const SiteSettingsSchema = new Schema<ISiteSettings>(
  {
    key: { type: String, enum: ["site"], default: "site", unique: true },
    siteName: { type: String, required: true, trim: true, maxlength: 80 },
    designerName: { type: String, required: true, trim: true, maxlength: 80 },
    profession: { type: String, required: true, trim: true, maxlength: 80 },
    tagline: { type: String, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 320 },
    location: {
      city: { type: String, trim: true, default: "", maxlength: 80 },
      region: { type: String, trim: true, default: "", maxlength: 80 },
      country: { type: String, trim: true, default: "", maxlength: 80 },
      countryCode: { type: String, trim: true, uppercase: true, default: "", maxlength: 2 },
    },
    timezone: { type: String, trim: true, default: "Asia/Kolkata", maxlength: 64 },
    email: { type: String, trim: true, lowercase: true, maxlength: 254 },
    phone: { type: String, trim: true, maxlength: 32 },
    whatsapp: { type: String, trim: true, maxlength: 20 },
    socialLinks: {
      type: [
        new Schema<SocialLinkEntry>(
          {
            label: { type: String, required: true, trim: true, maxlength: 40 },
            url: { type: String, required: true, trim: true, maxlength: 2048 },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    profileImage: { type: ImageAssetSchema, default: null },
    logo: { type: ImageAssetSchema, default: null },
    availabilityStatus: { type: String, enum: AVAILABILITY, default: "hidden" },
    seoDefaults: {
      title: { type: String, trim: true, maxlength: 120 },
      description: { type: String, trim: true, maxlength: 320 },
      ogImage: { type: ImageAssetSchema, default: null },
    },
    introduction: { type: String, trim: true, maxlength: 400 },
    bio: { type: [{ type: String, trim: true, maxlength: 1200 }], default: [] },
    services: {
      type: [
        new Schema<ServiceEntry>(
          {
            slug: { type: String, required: true, trim: true, match: SLUG_PATTERN, maxlength: 80 },
            title: { type: String, required: true, trim: true, maxlength: 80 },
            description: { type: String, required: true, trim: true, maxlength: 300 },
            exampleProject: { type: String, trim: true, maxlength: 140 },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    experience: {
      type: [
        new Schema<ExperienceEntry>(
          {
            role: { type: String, required: true, trim: true, maxlength: 80 },
            company: { type: String, required: true, trim: true, maxlength: 80 },
            location: { type: String, trim: true, maxlength: 80 },
            start: { type: String, trim: true, maxlength: 20 },
            end: { type: String, trim: true, maxlength: 20 },
            description: { type: String, trim: true, maxlength: 300 },
            clients: { type: String, trim: true, maxlength: 400 },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    selectedWorkLimit: { type: Number, min: 1, max: 12, default: 6 },
  },
  { timestamps: true },
);

SiteSettingsSchema.index({ "profileImage.publicId": 1 });

export const SiteSettingsModel =
  (models.SiteSettings as Model<ISiteSettings> | undefined) ?? model<ISiteSettings>("SiteSettings", SiteSettingsSchema);
