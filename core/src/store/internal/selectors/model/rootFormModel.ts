// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Selector } from "@com.mgmtp.a12.client/client-core";
import { Model, ActivitySelectors, ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";

import { createSelector } from "../selector.js";

import { documentModelReference, formModelInScene } from "./base.js";

/** Bundle of an activity root's form model with its combined document-and-validation model. @internal */
export interface RootFormModel {
	readonly formModel: FormModel;
	readonly documentAndValidationModel: Model.DocumentAndValidationModel;
}

/** Selects the activity root's form model with its combined document-and-validation model, or undefined if unresolvable. @internal */
export function rootFormModel(activityId: string): Selector<RootFormModel | undefined> {
	return (state) => rootFormModelReselect(state, activityId);
}

const rootFormModelReselect = createSelector(
	[
		(state: object) => ClientModelSelectors.models()(state),
		(state: object, activityId: string) => draftingRootFormModel(state, activityId)
	],
	(models, formModelRaw): RootFormModel | undefined => {
		if (!formModelRaw) {
			return undefined;
		}

		const documentModelName = documentModelReference(formModelRaw);

		if (!documentModelName) {
			return undefined;
		}

		const docModelRaw = models[documentModelName];

		if (!Model.isDocumentAndValidationModel(docModelRaw)) {
			return undefined;
		}

		return { formModel: formModelRaw, documentAndValidationModel: docModelRaw };
	}
);

function draftingRootFormModel(state: object, activityId: string): FormModel | undefined {
	const rootDocumentModelName = ActivitySelectors.activityPropById(
		activityId,
		(activity) => activity.descriptor.model
	)(state);

	return formModelInScene(state, activityId, rootDocumentModelName);
}
