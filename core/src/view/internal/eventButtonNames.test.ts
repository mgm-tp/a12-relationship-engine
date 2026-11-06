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

import * as Fs from "node:fs";
import * as Path from "node:path";

import { test, expect, describe } from "vitest";

import { isFormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";

import { eventButtonNames } from "./eventButtonNames.js";

function emptyFormModel(): FormModel {
	return {
		header: { id: "form1", modelType: "form", modelVersion: "1" },
		content: {
			subHeaderBox: { id: "subHeaderBox1" },
			footerBox: { id: "footerBox1" },
			screens: [],
			fieldConfiguration: { fieldMap: {} },
			groupConfiguration: { groupMap: {} },
			defaults: {},
			dependentScreenElements: {}
		}
	};
}

function eventButton(name: string): FormModel.EventButton {
	return { type: "EVENT", id: `id-${name}`, name, scope: "ALWAYS" };
}

function navigationButton(name: string): FormModel.NavigationButton {
	return { type: "NAVIGATION", id: `id-${name}`, name, target: "#next", scope: "ALWAYS" };
}

// The real ContractCDM-form.json (pre-build) is only under showcase/resources; showcase/target/data/models
// (used by core/src/test/mocks/ModelsUtil.ts's readFormModel) is a post-build artefact and additionally
// requires unmarshalling against a document model, which this oracle test doesn't need.
function readContractCdmFormModel(): FormModel {
	const modelPath = Path.join(
		import.meta.dirname,
		"..",
		"..",
		"..",
		"..",
		"showcase",
		"resources",
		"models",
		"scdm",
		"ContractCDM-form.json"
	);
	const model: unknown = JSON.parse(Fs.readFileSync(modelPath, "utf8"));

	if (!isFormModel(model)) {
		throw new Error(`"${modelPath}" does not fulfil the FormModel contract`);
	}

	return model;
}

describe("eventButtonNames", () => {
	test("returns an empty array for an empty model", () => {
		expect(eventButtonNames(emptyFormModel())).toEqual([]);
	});

	test("collects only EVENT button names, excluding NAVIGATION buttons", () => {
		const formModel: FormModel = {
			...emptyFormModel(),
			content: {
				...emptyFormModel().content,
				footerBox: { id: "footerBox1", majorButtons: { button: [eventButton("save"), navigationButton("next")] } }
			}
		};

		expect(eventButtonNames(formModel)).toEqual(["save"]);
	});

	test("collects EVENT buttons from both major and minor slots of the footer and subheader boxes", () => {
		const formModel: FormModel = {
			...emptyFormModel(),
			content: {
				...emptyFormModel().content,
				subHeaderBox: { id: "subHeaderBox1", majorButtons: { button: [eventButton("validate")] } },
				footerBox: {
					id: "footerBox1",
					majorButtons: { button: [eventButton("submit")] },
					minorButtons: { button: [eventButton("cancel")] }
				}
			}
		};

		expect(eventButtonNames(formModel)).toEqual(["validate", "cancel", "submit"]);
	});

	test("de-duplicates repeated EVENT button names", () => {
		const formModel: FormModel = {
			...emptyFormModel(),
			content: {
				...emptyFormModel().content,
				footerBox: {
					id: "footerBox1",
					majorButtons: { button: [eventButton("save")] },
					minorButtons: { button: [eventButton("save")] }
				}
			}
		};

		expect(eventButtonNames(formModel)).toEqual(["save"]);
	});

	test("oracle: reproduces the previously-hardcoded footer button set from the real Contract CDM form model", () => {
		expect(eventButtonNames(readContractCdmFormModel())).toEqual(["validate", "cancel", "submit", "save"]);
	});
});
