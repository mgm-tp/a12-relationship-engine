// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import { Model, ModelSelectors } from "@com.mgmtp.a12.client/client-core";
import { type Models, type FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import { type DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

import { Relationship as RelationshipClientApi } from "../../relationship.js";

/**
 * @internal
 * exported for testing purpose
 */
export namespace RelationshipDataProviderSelectors {
	export function selectDocumentModel(state: object, documentModelName: string): DocumentModel {
		const documentModelInformation = ModelSelectors.modelByName(
			documentModelName,
			Model.isDocumentAndValidationModel
		)(state);
		if (documentModelInformation === undefined) {
			throw new Error(`The document model "${documentModelName}" cannot be found!"`);
		}

		return documentModelInformation;
	}

	export function selectLinkDocumentModel(state: object, relationshipModelName: string): DocumentModel | undefined {
		const linkDocumentModelName = selectLinkDocumentModelName(state, relationshipModelName);
		if (linkDocumentModelName === undefined) {
			return undefined;
		}

		const linkDocumentModel = ModelSelectors.modelByName(
			linkDocumentModelName,
			Model.isDocumentAndValidationModel
		)(state);

		if (linkDocumentModel === undefined) {
			throw new Error(
				`Cannot find link document model ${linkDocumentModelName} of relationship model ${relationshipModelName} in store`
			);
		}

		return linkDocumentModel;
	}

	export function selectLinkDocumentModelName(state: object, relationshipModelName: string): string | undefined {
		const relationshipModel = ModelSelectors.modelByName(
			relationshipModelName,
			RelationshipClientApi.isRelationshipModel
		)(state);

		if (relationshipModel === undefined) {
			throw new Error(`Cannot find relationship model ${relationshipModelName} in store`);
		}

		return relationshipModel.content.linkDocumentModel ?? undefined;
	}

	export function selectLinkDocumentModelTuple(
		state: object,
		activityId: string,
		relationshipModelName: string
	): Models | undefined {
		const linkDocumentModel = selectLinkDocumentModel(state, relationshipModelName);
		if (!linkDocumentModel) {
			return undefined;
		}

		const linkFormModel = selectFormModelUsingDocumentModel(state, activityId, linkDocumentModel.header.id);
		if (!linkFormModel) {
			return undefined;
		}

		return { formModel: linkFormModel, documentModel: linkDocumentModel } as Models;
	}

	export function selectModelTuple(
		state: object,
		activityId: string,
		documentModel: DocumentModel
	): Models | undefined {
		const linkFormModel = selectFormModelUsingDocumentModel(state, activityId, documentModel.header.id);
		if (!linkFormModel) {
			return undefined;
		}

		return { formModel: linkFormModel, documentModel } as Models;
	}

	export function selectFormModelUsingDocumentModel(
		state: object,
		activityId: string,
		documentModelId: string
	): FormModel | undefined {
		const modelsInScene = ModelSelectors.allModelsInScene(activityId)(state);
		const formModel = modelsInScene.find(
			(m) =>
				m.header.modelType === "form" &&
				m.header.modelReferences?.some((ref) => ref.modelType === "document" && ref.reference === documentModelId)
		);

		return formModel ? (formModel as FormModel) : undefined;
	}
}
