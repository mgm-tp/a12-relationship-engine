// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 * @experimental
 */
import { type ModelPath } from "@com.mgmtp.a12.base/base-model-api/lib/main/model/index.js";
import { type EntityInstancePath } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

/**
 * @internal
 */
export function makeRowsPathForRepeat(modelPath: ModelPath, context: EntityInstancePath): EntityInstancePath {
	const documentPath = intersect(modelPath, context);

	modelPath.slice(documentPath.length).forEach((segment, idx, all) => {
		// the last element gets a 0 index, all other indices must default to 1
		const index = idx === all.length - 1 ? 0 : 1;
		documentPath.push({ ...segment, index });
	});

	return documentPath;
}

function intersect(modelPath: ModelPath, context: EntityInstancePath): EntityInstancePath {
	const contextPart = context.slice(0, modelPath.length);
	const index = contextPart.findIndex((e, i) => e.elementName !== modelPath[i].elementName);
	return index < 0 ? contextPart : context.slice(0, index);
}
