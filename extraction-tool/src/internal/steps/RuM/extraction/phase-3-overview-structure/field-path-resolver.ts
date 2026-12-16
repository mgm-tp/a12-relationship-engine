// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { DocumentServiceFactory } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { deserializeReferencedModel } from "./referenced-document-model-lookup.js";
import type { FieldPath } from "./types.js";

/** Builds a FieldPath by resolving each segment of the kernel model path. */
export function buildFieldPathFromDocumentModel(
	elementId: string,
	rawDocumentModel: unknown,
	resolveModel: (id: string) => unknown
): FieldPath | undefined {
	const dm = deserializeReferencedModel(rawDocumentModel, resolveModel);
	const factory = new DocumentServiceFactory();
	const searchService = factory.getDocumentModelSearchService(dm);
	const modelPath = searchService.getPathById(elementId);

	if (modelPath === undefined) {
		return undefined;
	}

	const segments: Array<{ elementId: string; name: string }> = [];

	for (let i = 0; i < modelPath.length; i++) {
		// getByPath on a prefix of a path returned by getPathById always resolves.
		const element = searchService.getByPath(modelPath.slice(0, i + 1));

		if (element === undefined) {
			return undefined;
		}

		segments.push({ elementId: element.id, name: element.name });
	}

	return segments;
}

/** Formats a FieldPath into a slash-separated elementId string (e.g., "group_60e44/field_dbbc9"); returns empty string for undefined or empty path. */
export function formatFieldPath(path: FieldPath | undefined): string {
	if (!path || path.length === 0) {
		return "";
	}

	return path.map((segment) => segment.elementId).join("/");
}
