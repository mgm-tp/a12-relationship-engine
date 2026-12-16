// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import { type Selector, ModelSelectors, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import { isFormModel } from "@com.mgmtp.a12.formengine/formengine-core";

import { getBindingConfiguration } from "../shared/BindingConfiguration.js";

import type { Relationship } from "./relationship.js";

/** @ignore */
export namespace BindingsSelectors {
	/** @internal */
	export function bindingConfiguration({
		activityId
	}: {
		readonly activityId: string;
	}): Selector<Relationship.UiConfigurationBinding[] | undefined> {
		return (state) => {
			const activity = ActivitySelectors.activityById(activityId)(state);

			if (activity === undefined) {
				return undefined;
			}

			const criteria = {
				activityId,
				modelType: "form",
				documentModel: activity.descriptor.model
			};
			const formModel = ModelSelectors.modelInScene(criteria, isFormModel)(state);

			if (formModel === undefined) {
				return undefined;
			}

			return getBindingConfiguration(formModel);
		};
	}
}
