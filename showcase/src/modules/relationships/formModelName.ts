// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { RelationshipEngineArch } from "../../viewNGComponents.js";

/**
 * Forms kept as two copies: `<name>` references Relationship UI Models, `<name>-legacy` carries the
 * legacy `bindingConfiguration`. SME cannot edit a form that mixes both.
 */
const SPLIT_FORMS: ReadonlySet<string> = new Set([
	"BusinessPartner-form",
	"Contract-form",
	"ContractCDM-form",
	"LegalEntity-form",
	"LegalEntityCDM-form",
	"NaturalPerson-form",
	"NaturalPersonCDM-form",
	"NaturalPersonCDMNoRepeatable-form",
	"PolicyHolderCDM-form",
	"TeamMemberCDM-form",
	"Brand-form",
	"Bundle-form",
	"BundleBrandStandalone-form",
	"Category-form",
	"Product-form",
	"ProductBrandStandalone-form"
]);

/**
 * Resolves a form model name to the copy that the given Relationship Engine architecture renders.
 */
export function formModelName(name: string, arch: RelationshipEngineArch): string {
	return arch === "legacy" && SPLIT_FORMS.has(name) ? `${name}-legacy` : name;
}
