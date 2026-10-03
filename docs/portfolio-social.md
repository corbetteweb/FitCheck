# Portfolio & Social domain baseline

This document records the implementation contract for the remaining Portfolio & Social stories.

## Canonical fashion references

Garments keep separate references for:
- brand
- designer/maker
- product
- retailer/place purchased
- retailer location

Canonical catalog records support aliases, status, website/image metadata, provenance, and a `mergedIntoId` redirect so duplicate records can be consolidated without breaking saved FitChecks. A user can temporarily attach a custom catalog reference and submit it for review when a canonical entity is missing.

## Store and retailer locations

A retailer can have many locations. Location records support:
- physical stores
- online sources
- pop-ups
- thrift/vintage markets
- other source types

Physical records support address components and optional coordinates. Online records support canonical URL/domain without a street address. Store-source data is deliberately separate from where a user took an outfit photo; precise personal location is not part of the garment-commerce reference.

## Professional profiles

### Stylist
A stylist profile supports specialties, service area, remote availability, portfolio FitChecks, professional links, contact/booking preference, and verification state.

### Brand/company
A brand/company profile links an organization to a canonical brand. It supports official identity, verification, products/campaigns, retailer relationships, delegated team access, and explicit organic/official/promoted/sponsored disclosure.

### Retailer/store owner
A retailer profile links an organization to a canonical retailer and one or more store locations. It supports verification, staff delegation, brands carried, photos, events, and future inventory/location discovery.

Professional/business verification reuses the existing `@fitcheck/verification` flow: matching organization-domain email can receive a one-time code; otherwise the request moves to manual review.

## Clothing-care provider discovery

The provider schema supports tailors, alterations, dry cleaners, cobblers, leather repair, textile repair, restoration, and specialty care, with contact/location, specialties, source provenance, and verification status.

Provider businesses are **not permanently hardcoded into the app**. The intended discovery pipeline is:
1. retrieve current businesses from an approved local/business data source
2. normalize them to `CareProvider`
3. cache/preload useful records for new-user discovery
4. refresh source metadata and stale records
5. rank by requested service and coarse/consented geography

This gives a new user useful results without making a static seed file the long-term source of truth.

## Production follow-through

The domain contracts are complete, but live production behavior still requires:
- persistent database/storage for profiles/catalog additions
- authenticated account/organization ownership
- external current-business provider ingestion
- UI surfaces for editing professional profiles and provider discovery
- moderation/privacy controls already defined in the Quality, Safety & Accessibility baseline

These are implementation/release integrations, not unresolved product-definition requirements.
