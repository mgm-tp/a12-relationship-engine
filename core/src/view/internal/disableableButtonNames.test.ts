// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";

import { disableableButtonNames } from "./disableableButtonNames.js";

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

function emptyScreen(
	id: string,
	boxes?: { subHeaderBox?: FormModel.HeaderFooterType; footerBox?: FormModel.HeaderFooterType }
): FormModel.Screen {
	return { id, name: id, screenElements: [], ...boxes };
}

function eventButton(name: string): FormModel.EventButton {
	return { type: "EVENT", id: `id-${name}`, name, scope: "ALWAYS" };
}

function navigationButton(name: string): FormModel.NavigationButton {
	return { type: "NAVIGATION", id: `id-${name}`, name, target: "#next", scope: "ALWAYS" };
}

describe("disableableButtonNames", () => {
	test("returns an empty array for an empty model", () => {
		expect(disableableButtonNames(emptyFormModel())).toEqual([]);
	});

	test("collects both EVENT and NAVIGATION button names", () => {
		const formModel: FormModel = {
			...emptyFormModel(),
			content: {
				...emptyFormModel().content,
				footerBox: { id: "footerBox1", majorButtons: { button: [eventButton("save"), navigationButton("next")] } }
			}
		};

		expect(disableableButtonNames(formModel)).toEqual(["save", "next"]);
	});

	test("collects buttons from both major and minor slots of the footer and subheader boxes", () => {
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

		expect(disableableButtonNames(formModel)).toEqual(["validate", "cancel", "submit"]);
	});

	test("de-duplicates repeated button names", () => {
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

		expect(disableableButtonNames(formModel)).toEqual(["save"]);
	});

	test("collects a NAVIGATION button from a screen-level subHeaderBox", () => {
		const formModel: FormModel = {
			...emptyFormModel(),
			content: {
				...emptyFormModel().content,
				screens: [
					emptyScreen("screen1", {
						subHeaderBox: { id: "subHeaderBox1", majorButtons: { button: [navigationButton("goToScreen2")] } }
					})
				]
			}
		};

		expect(disableableButtonNames(formModel)).toEqual(["goToScreen2"]);
	});

	test("collects a NAVIGATION button from a screen-level footerBox", () => {
		const formModel: FormModel = {
			...emptyFormModel(),
			content: {
				...emptyFormModel().content,
				screens: [
					emptyScreen("screen1", {
						footerBox: { id: "footerBox1", majorButtons: { button: [navigationButton("goToScreen2")] } }
					})
				]
			}
		};

		expect(disableableButtonNames(formModel)).toEqual(["goToScreen2"]);
	});

	test("collects an EVENT button from a screen-level box", () => {
		const formModel: FormModel = {
			...emptyFormModel(),
			content: {
				...emptyFormModel().content,
				screens: [
					emptyScreen("screen1", {
						footerBox: { id: "footerBox1", majorButtons: { button: [eventButton("screenSave")] } }
					})
				]
			}
		};

		expect(disableableButtonNames(formModel)).toEqual(["screenSave"]);
	});

	test("is undefined-safe for a screen with neither box", () => {
		const formModel: FormModel = {
			...emptyFormModel(),
			content: {
				...emptyFormModel().content,
				screens: [emptyScreen("screen1")]
			}
		};

		expect(disableableButtonNames(formModel)).toEqual([]);
	});

	test("a name duplicated across a form-level and a screen-level box appears once", () => {
		const formModel: FormModel = {
			...emptyFormModel(),
			content: {
				...emptyFormModel().content,
				footerBox: { id: "footerBox1", majorButtons: { button: [eventButton("save")] } },
				screens: [
					emptyScreen("screen1", {
						footerBox: { id: "footerBox1", majorButtons: { button: [eventButton("save")] } }
					})
				]
			}
		};

		expect(disableableButtonNames(formModel)).toEqual(["save"]);
	});
});
