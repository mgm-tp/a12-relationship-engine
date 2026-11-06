/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

import type { DynamicFlow, DynamicConfiguration } from "@com.mgmtp.a12.client/client-core";

import type { ViewNGComponents } from "../../../viewNGComponents.js";

import { CustomizationFormEngine } from "./CustomizationFormEngine.js";
import { ParentFieldReloadFormEngine } from "./ParentFieldReloadFormEngine.js";

const SECTION = "CustomizationExamples";

/**
 * CDM flow for the customization examples: `BusinessPartnerCDM` overview, drilling into a
 * `LegalEntity` document rendered with the shared {@link CustomizationFormEngine} customizations
 * (row styling, changelog badges, quick-add button).
 */
function createCDMFlow({ ShowcaseOverview }: ViewNGComponents): DynamicFlow {
	const module = "CustomizationCDM";

	return {
		name: "CustomizationCDMFlow",
		scenes: [
			{
				name: "CustomizationCDMOverview",
				matches: (d) => d.section === SECTION && d.model === "BusinessPartnerCDM" && !d.instance && d.module === module,
				sceneChange: {
					onEnter: [
						{ type: "DYNAMIC_CLEAR_REGION", region: "/CONTENT" },
						{
							type: "DYNAMIC_ADD_VIEW",
							region: "/CONTENT",
							component: ShowcaseOverview,
							models: [{ modelType: "overview", name: "BusinessPartnerCDM-overview" }]
						}
					]
				}
			},
			{
				name: "CustomizationCDMDetail",
				matches: (d) =>
					d.section === SECTION && d.model === "LegalEntity-document" && !!d.instance && d.module === module,
				sceneChange: {
					onEnter: [
						{
							type: "DYNAMIC_ADD_VIEW",
							region: "/CONTENT",
							component: CustomizationFormEngine,
							models: [{ modelType: "form", name: "LegalEntityCDM-form" }]
						}
					]
				}
			}
		]
	};
}

/**
 * Non-CDM counterpart flow. `LegalEntity-document` and `NaturalPerson-document` are both
 * `BusinessPartner-document` subtypes, which is what makes the hardcoded `sourceRole` valid.
 */
function createNonCDMFlow({ ShowcaseOverview }: ViewNGComponents): DynamicFlow {
	const module = "CustomizationNonCDM";

	return {
		name: "CustomizationNonCDMFlow",
		scenes: [
			{
				name: "CustomizationNonCDMOverview",
				matches: (d) =>
					d.section === SECTION && d.model === "BusinessPartner-document" && !d.instance && d.module === module,
				sceneChange: {
					onEnter: [
						{ type: "DYNAMIC_CLEAR_REGION", region: "/CONTENT" },
						{
							type: "DYNAMIC_ADD_VIEW",
							region: "/CONTENT",
							component: ShowcaseOverview,
							models: [{ modelType: "overview", name: "BusinessPartner-overview" }]
						}
					]
				}
			},
			{
				name: "CustomizationNonCDMDetail",
				matches: (d) => d.section === SECTION && !!d.model && !!d.instance && d.module === module,
				sceneChange: {
					onEnter: [
						{
							type: "DYNAMIC_ADD_VIEW",
							region: "/CONTENT",
							component: CustomizationFormEngine,
							models: [
								{ modelType: "form", name: "NaturalPerson-form", documentModel: "NaturalPerson-document" },
								{ modelType: "form", name: "LegalEntity-form", documentModel: "LegalEntity-document" }
							]
						}
					]
				}
			}
		]
	};
}

/** Manual-reload flow: the same Product form, but with a reload button on the Category binding and no saga behind it. */
function createParentFieldFlow({ ShowcaseOverview }: ViewNGComponents): DynamicFlow {
	const module = "CustomizationParentField";

	return {
		name: "CustomizationParentFieldFlow",
		scenes: [
			{
				name: "CustomizationParentFieldOverview",
				matches: (d) => d.section === SECTION && d.model === "Product" && !d.instance && d.module === module,
				sceneChange: {
					onEnter: [
						{ type: "DYNAMIC_CLEAR_REGION", region: "/CONTENT" },
						{
							type: "DYNAMIC_ADD_VIEW",
							region: "/CONTENT",
							component: ShowcaseOverview,
							models: [{ modelType: "overview", name: "Product-overview" }]
						}
					]
				}
			},
			{
				name: "CustomizationParentFieldDetail",
				matches: (d) => d.section === SECTION && d.model === "Product-document" && !!d.instance && d.module === module,
				sceneChange: {
					onEnter: [
						{
							type: "DYNAMIC_ADD_VIEW",
							region: "/CONTENT",
							component: ParentFieldReloadFormEngine,
							models: [
								{ modelType: "form", name: "Product-form", documentModel: "Product-document" },
								{ modelType: "form", name: "Bundle-form", documentModel: "Bundle-document" }
							]
						}
					]
				}
			}
		]
	};
}

/**
 * Module contributing the composable-only customization examples (row styling, changelog badges,
 * quick-add button), demonstrating the same components against both a CDM `LegalEntity` and a
 * non-CDM `LegalEntity`/`NaturalPerson` (both `BusinessPartner-document` subtypes) relationship
 * flow.
 */
export function createCustomizationExamplesModule(views: ViewNGComponents): DynamicConfiguration {
	return {
		id: "relationships.customization",
		flows: [createCDMFlow(views), createNonCDMFlow(views), createParentFieldFlow(views)]
	};
}
