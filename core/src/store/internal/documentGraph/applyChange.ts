// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { ReferencedModel } from "@com.mgmtp.a12.client/client-core";
import type { ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { Changelog, type DocumentGraph } from "../state.js";

import { applyCdmRootComputed } from "./changes/applyCdmRootComputed.js";
import { applyDocAdded } from "./changes/applyDocAdded.js";
import { applyDocChanged } from "./changes/applyDocChanged.js";
import { applyLinkAdded } from "./changes/applyLinkAdded.js";
import { applyLinkDeleted } from "./changes/applyLinkDeleted.js";
import { applyLinkDocChanged } from "./changes/applyLinkDocChanged.js";
import { applySubDocumentGraphAdded } from "./changes/applySubDocumentGraphAdded.js";

export function applyChange(
	documentGraph: DocumentGraph,
	change: Changelog.Change,
	modelsInScene: ReferencedModel.Instance[],
	modelGraph?: ModelGraph
): DocumentGraph {
	// Dispatch to the concrete apply-handler for this changelog entry.
	const next = dispatch(documentGraph, change, modelsInScene, modelGraph);

	// Bump index for all change kinds (including ephemeral ones like cdmRootComputed/subDocumentGraphAdded)
	// to maintain a monotonic ordering across the full changelog sequence.
	return { ...next, changelogIndex: next.changelogIndex + 1 };
}

function dispatch(
	documentGraph: DocumentGraph,
	change: Changelog.Change,
	modelsInScene: ReferencedModel.Instance[],
	modelGraph: ModelGraph | undefined
): DocumentGraph {
	if (Changelog.DocAdded.isInstance(change)) {
		return applyDocAdded(documentGraph, change);
	} else if (Changelog.DocChanged.isInstance(change)) {
		return applyDocChanged(documentGraph, change, modelsInScene);
	} else if (Changelog.LinkAdded.isInstance(change)) {
		return applyLinkAdded(documentGraph, change, modelsInScene, modelGraph);
	} else if (Changelog.LinkDeleted.isInstance(change)) {
		return applyLinkDeleted(documentGraph, change);
	} else if (Changelog.LinkDocChanged.isInstance(change)) {
		return applyLinkDocChanged(documentGraph, change, modelsInScene);
	} else if (Changelog.CdmRootComputed.isInstance(change)) {
		return applyCdmRootComputed(documentGraph, change);
	} else if (Changelog.SubDocumentGraphAdded.isInstance(change)) {
		return applySubDocumentGraphAdded(documentGraph, change);
	} else {
		throw new Error(`Unknown change type: ${change.kind}`);
	}
}
