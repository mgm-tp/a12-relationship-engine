// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import * as Fs from "node:fs";
import * as Path from "node:path";

import { isModelInstance, type Model as ModelAPI } from "@com.mgmtp.a12.base/base-model-api/lib/main/model/index.js";
import { type Model } from "@com.mgmtp.a12.client/client-core";
import {
	defaultValueParser,
	type FormModel,
	isFormModel,
	unmarshallFormModel
} from "@com.mgmtp.a12.formengine/formengine-core";
import { DocumentServiceFactory } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/index.js";
import {
	type DocumentModel,
	type IGeneratedCodeAccessor
} from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";
import { GeneratedCodeAccessorFactory } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/facade.js";
import { isOverviewModel, type OverviewModel } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import { InternalModelSelectors } from "../../internal/shared/selectors.js";

import { type ModelMap } from "../utils/models.js";

export function createTestModels(modelDescriptors: Model.Descriptor[]): ModelAPI[] {
	return modelDescriptors.map(({ name, modelType }) => readModelType(name, modelType));
}

export function createA12TestModels(documentModelName: string, formModelName: string): ModelAPI[] {
	return [readDocumentAndValidationModel(documentModelName), readFormModel(formModelName)];
}

export function modelListToMap(models: ModelAPI[]): ModelMap {
	let map = {};
	for (const m of models) {
		map = { ...map, [m.header.id]: m };
	}
	return map;
}

export function readModelFile(modelName: string): string {
	return Fs.readFileSync(
		Path.join(import.meta.dirname, "..", "..", "..", "..", "showcase", "target", "models", modelName),
		"utf8"
	);
}

function readModelType(name: string, type: string): ModelAPI {
	switch (type) {
		case "document":
			return readDocumentAndValidationModel(name);
		case "form":
			return readFormModel(name);
		default:
			return readModel(name);
	}
}

export function readModel(modelName: string): ModelAPI {
	const model = JSON.parse(readModelFile(`${modelName}.json`));

	if (!isModelInstance(model)) {
		throw new Error(`Model "${modelName}" does not fullfil the model API!`);
	}

	return model;
}

export function readDocumentAndValidationModel(modelName: string): Model.DocumentAndValidationModel {
	return createDocumentAndValidationModel(
		new DocumentServiceFactory().getDocumentModelSerializer().deserialize(JSON.stringify(readModel(modelName))),
		new GeneratedCodeAccessorFactory().createScriptAccessor(readModelFile(`${modelName}.validation.js`))
	);
}

export function createDocumentAndValidationModel(
	documentModel: DocumentModel,
	generatedCodeAccessor: IGeneratedCodeAccessor
): Model.DocumentAndValidationModel {
	return { ...documentModel, generatedCodeAccessor };
}

export function readFormModel(modelName: string): FormModel {
	const formModel = readModel(modelName);

	if (!isFormModel(formModel)) {
		throw new Error(`Model "${modelName}" is not a form model!`);
	}

	const { generatedCodeAccessor, ...documentModel } = readDocumentAndValidationModel(
		InternalModelSelectors.getDocumentModelReference(formModel)
	);

	return unmarshallFormModel(formModel, documentModel, defaultValueParser(documentModel));
}

export function readOverviewModel(modelName: string): OverviewModel {
	const overviewModel = readModel(modelName);

	if (!isOverviewModel(overviewModel)) {
		throw new Error(`Model "${modelName}" is not an overview model!`);
	}

	return overviewModel;
}
