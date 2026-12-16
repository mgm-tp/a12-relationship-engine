// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { select, type SagaGenerator } from "typed-redux-saga";

import { Changelog } from "../../../../store/index.js";
import { ModelSelectors } from "../../../../store/index.js";
import { ChangelogSelectors } from "../../../../store/index.js";

/**
 * Scans the activity's changelog for `linkAdded` entries that are missing a required link document.
 * A link document is required when the relationship model declares a `linkDocumentModel`.
 * The check is `linkDocument === undefined`; if a document is already present, the entry is skipped.
 *
 * @internal
 */
export function* collectMissingLinkDocuments(activityId: string): SagaGenerator<Changelog.LinkAdded[]> {
	const changelog = yield* select(ChangelogSelectors.changelog(activityId));

	if (!changelog) {
		return [];
	}

	const missing: Changelog.LinkAdded[] = [];

	for (const change of changelog.changes) {
		if (!Changelog.LinkAdded.isInstance(change) || change.linkDocument !== undefined) {
			continue;
		}

		const relationshipName = change.linkRef.linkDescriptor.relationshipModel;
		const rm = yield* select(ModelSelectors.relationshipModel(relationshipName));

		if (rm?.content.linkDocumentModel) {
			missing.push(change);
		}
	}

	return missing;
}
