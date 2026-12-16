// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/data-provider
 * @experimental
 */

import { put, call, type SagaGenerator } from "typed-redux-saga";

import { setThumbnails, convertThumbnailResponse } from "@com.mgmtp.a12.client/client-core/a12internal";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import type { RequestSelectorMap } from "../../server-connectors/request-selector-map.js";
import { CddActions } from "../cdd/redux/index.js";
import type { QueryPath } from "../cdmCommons/queryPath.js";

import { convertToInternalRepresentation } from "./convertToInternalRepresentation.js";
import { loadDG } from "./loadDG.js";

/** @internal */
export function* loadPath(
	activityId: string,
	documentModel: DocumentModel,
	queryRoot: QueryPath,
	selectedLinkId: string | undefined,
	requestSelectorMap: RequestSelectorMap
): SagaGenerator<void> {
	const cdmName = documentModel.header.id;
	const { documents, links, thumbnailResponse } = yield* call(
		loadDG,
		{ cdmName, queryRoot, activityId },
		requestSelectorMap
	);

	if (thumbnailResponse) {
		yield* put(setThumbnails({ activityId, thumbnails: convertThumbnailResponse(thumbnailResponse) }));
	}

	const documentGraph = yield* call(convertToInternalRepresentation, cdmName, documents, links);

	yield* put(
		CddActions.merge({
			cdm: documentModel,
			documentGraph,
			path: queryRoot.path,
			rootDoc: queryRoot.docRef,
			activityId,
			selectedLinkId
		})
	);
}
