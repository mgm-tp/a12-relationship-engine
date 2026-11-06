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
