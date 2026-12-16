// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * Document selectors — resolve documents and their relationship neighbours from the activity's
 * current document and link state. That state is kept in step with the changes recorded during
 * this session, so these reads are already current, including edits that have not been saved yet.
 * Deleted entities are the one exception: a deletion removes the data, so nothing here can bring
 * it back — use `ChangelogSelectors` (for example `deletedLink` / `deletedLinkByParticipants`) for
 * that case and join the two results yourself.
 * @experimental
 */
export * as DocumentSelectors from "./document/index.js";
