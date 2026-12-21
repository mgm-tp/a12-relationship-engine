// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module shared
 */

import { type Model as ModelAPI } from "@com.mgmtp.a12.base/base-model-api/lib/main/model/index.js";
import { LoggerFactory } from "@com.mgmtp.a12.utils/utils-logging";

import { type Relationship } from "../relationship/relationship.js";

/**
 *
 * This is the best solution that is currently possible. In the future the
 * binding configuration should be a separate file.
 */
export function getBindingConfiguration(model: ModelAPI): Relationship.UiConfigurationBinding[] | undefined {
	const bindingAnnotation = model.header.annotations?.find(({ name }) => name === "bindingConfiguration");
	if (bindingAnnotation?.value === undefined) {
		return undefined;
	}

	try {
		return JSON.parse(bindingAnnotation.value);
	} catch (error) {
		LoggerFactory.getLogger("core/model").warn(
			`The model with the id "${model.header.id}" contains a non-parsable "bindingConfiguration".`,
			model,
			error
		);
		return undefined;
	}
}
