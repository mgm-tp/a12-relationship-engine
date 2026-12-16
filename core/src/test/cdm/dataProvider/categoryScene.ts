// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type FormModel, defaultValueParser, unmarshallFormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import { type DocumentModel, DocumentServiceFactory } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { readModel, readModelFile, createTestModels } from "../../mocks/ModelsUtil.js";

import type { Scene } from "./saveLifecycleScene.js";

interface SerializedGroup {
	readonly id: string;
	readonly name: string;
	readonly Group: { readonly elements?: SerializedElement[] };
}

type SerializedElement = SerializedGroup | { readonly id: string; readonly name: string; readonly Field: object };

interface SerializedDocumentModel {
	readonly header: { readonly id: string; readonly annotations: object[]; readonly modelReferences: object[] };
	readonly content: { readonly modelInfo: object; readonly modelRoot: { readonly rootGroups: SerializedGroup[] } };
}

export const CATEGORY = "Category-document";
export const CATEGORY_CDM = "CategoryCDM";
export const CHILD_CATEGORIES = "ChildCategory";

export function categoryScene(): Scene {
	const category = JSON.parse(readModelFile(`${CATEGORY}.json`)) as SerializedDocumentModel;
	const [properties, meta] = category.content.modelRoot.rootGroups;
	const childCategories: SerializedGroup & { type: string; annotations: object[] } = {
		type: "Group",
		id: CHILD_CATEGORIES,
		name: CHILD_CATEGORIES,
		annotations: [
			{ name: "cdm.relationship", value: "CategoryCategory" },
			{ name: "cdm.sourceRole", value: "ParentCategory" },
			{ name: "cdm.targetRole", value: CHILD_CATEGORIES },
			{ name: "cdm.targetDocumentModel", value: CATEGORY }
		],
		Group: {
			repeatability: 999,
			elements: [
				withIdPrefix(properties, "child_"),
				{ type: "Field", id: "child_t_docRef", name: "t_docRef", Field: { fieldType: { type: "StringType" } } },
				withIdPrefix(meta, "child_")
			]
		} as SerializedGroup["Group"]
	};
	const cdmJson: SerializedDocumentModel = {
		header: {
			...category.header,
			id: CATEGORY_CDM,
			annotations: [{ name: "cdm.queryRoot", value: CATEGORY }],
			modelReferences: [{ modelType: "document", purpose: "composedData", reference: CATEGORY }]
		},
		content: {
			...category.content,
			modelInfo: { name: CATEGORY_CDM, immutable: false },
			modelRoot: { rootGroups: [properties, childCategories, meta] }
		}
	};
	const cdm = new DocumentServiceFactory().getDocumentModelSerializer().deserialize(JSON.stringify(cdmJson));
	const formModel = unmarshallFormModel(categoryCdmForm(), cdm, defaultValueParser(cdm)) as FormModel;
	const models = { documentModel: cdm as DocumentModel, formModel };

	return {
		rootModel: CATEGORY,
		modelsInScene: [
			cdm,
			...createTestModels([{ name: CATEGORY, modelType: "document" }]),
			readModel("CategoryCategory")
		],
		modelsOf: () => models
	};
}

function categoryCdmForm(): Parameters<typeof unmarshallFormModel>[0] {
	const name = { type: "Control", id: "control-name", elementRef: "F1" };
	const row = { type: "Row", id: "row-1", cell: [name] };
	const grid = { type: "ControlGrid", id: "grid-1", name: "grid", row: [row] };

	return {
		header: {
			id: `${CATEGORY_CDM}-form`,
			modelType: "form",
			modelVersion: "39.0.0",
			locales: [{ code: "en" }],
			labels: [],
			annotations: [],
			modelReferences: [
				{ alias: CATEGORY_CDM, modelType: "document", purpose: "data binding", reference: CATEGORY_CDM }
			]
		},
		content: {
			subHeaderBox: { id: "subHeaderBox" },
			footerBox: { id: "footerBox" },
			screens: [{ id: "screen", name: "screen", screenElements: [grid] }],
			fieldConfiguration: { field: [] },
			groupConfiguration: {},
			defaults: {}
		}
	} as unknown as Parameters<typeof unmarshallFormModel>[0];
}

function withIdPrefix<T extends SerializedElement>(element: T, prefix: string): T {
	const prefixed = { ...element, id: `${prefix}${element.id}` };

	if (!("Group" in prefixed) || prefixed.Group.elements === undefined) {
		return prefixed;
	}

	return {
		...prefixed,
		Group: { ...prefixed.Group, elements: prefixed.Group.elements.map((child) => withIdPrefix(child, prefix)) }
	};
}
