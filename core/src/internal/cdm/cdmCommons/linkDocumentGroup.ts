// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type DocumentModel, type EntityInstancePath } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

import { findModelElementByPath } from "../commons/modelUtils.js";

import { LINKDOC_GROUPNAME } from "./cddTechnical.js";
import { isRelationshipGroup } from "./relationshipGroup.js";

/** @internal */
export function isLinkDocGroup(element: DocumentModel.Element, path: EntityInstancePath, cdm: DocumentModel): boolean {
	const parentElement = findModelElementByPath(cdm, path.slice(0, -1));
	return (
		element.type === "Group" &&
		element.name === LINKDOC_GROUPNAME &&
		!!parentElement &&
		parentElement.type === "Group" &&
		isRelationshipGroup(parentElement)
	);
}
