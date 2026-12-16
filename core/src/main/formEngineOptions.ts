// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import {
	DocumentPath,
	type DocumentDescriptor,
	type FormEngineSagaOptions
} from "@com.mgmtp.a12.formengine/formengine-core";
import type { EntityInstancePath } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { DataHolderSelectors } from "../store/index.js";

/**
 * Creates Form Engine saga options with the RE document-descriptor selector wired in as the default.
 */
export function createRelationshipEngineFormEngineOptions(options?: FormEngineSagaOptions): FormEngineSagaOptions {
	return {
		...options,
		documentDescriptorSelector: createRelationshipEngineDocumentDescriptorSelector(options?.documentDescriptorSelector)
	};
}

/**
 * Resolves the exact document descriptor for a given entity instance path in an RE/CDM activity.
 */
export function createRelationshipEngineDocumentDescriptorSelector(
	override?: FormEngineSagaOptions["documentDescriptorSelector"]
): Required<FormEngineSagaOptions>["documentDescriptorSelector"] {
	return (state: object, activityId: string, documentPath: EntityInstancePath): DocumentDescriptor => {
		const overrideResult = override?.(state, activityId, documentPath);

		if (overrideResult) {
			return overrideResult;
		}

		const result = DataHolderSelectors.documentDescriptor(activityId, documentPath)(state);

		if (!result) {
			const path = DocumentPath.toString(documentPath);
			throw new Error(`Cannot find document descriptor for ${path} for activity ${activityId}`);
		}

		return result;
	};
}
