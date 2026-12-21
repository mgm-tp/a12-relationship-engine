// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import {
	type Change,
	type GroupAdded,
	DocumentPath,
	type ReadonlyObjectMap
} from "@com.mgmtp.a12.formengine/formengine-core";
import { type GroupInstance } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

import { assertObjectType } from "../../../../shared/assertion.js";
import { DocumentUtils, comparePaths } from "../../../../shared/utils.js";
import { DOCUMENT_SERVICE } from "../../../cdmCommons/documentService.js";
import { notUndefined } from "../../../commons/utils.js";

type GroupAddedPathMap = { [path: string]: { count: number; updated: number } };

const KERNEL_OFFSET = 1;

/**
 * @internal
 *
 * Pre-processes the changes handed via the ChangeCddDocumentPayload.
 *
 * Following mutations are applied:
 *
 * * The path of "GroupAdded" changes is changed from the path of the repeatable
 * group (index 0) or the source of a cloned repeatable group to the path of the
 * added group instance.
 * * The changes are sorted by their path. This is done to prevent "sparse
 * errors" from kernel. "Revert" changes, which have no path, are sorted to the
 * end.
 */
export function preProcessChanges(changeMap: ReadonlyObjectMap<Change>, document: object): Change[] {
	let groupAddedPathMap: GroupAddedPathMap = {};
	const changes = Object.values(changeMap).filter(notUndefined);

	// First pass: counting changes for the same path, e.g. multiple GroupAdded for multi file upload
	changes.filter(isGroupAddedChange).forEach((change) => {
		groupAddedPathMap = countGroupAdded(change, groupAddedPathMap);
	});

	/*
	 * Second pass: processing and sorting

	 * sort changes to prevent "sparse errors" in kernel ( e.g. when updating an index > 1 when empty)

	 * A simple sort over stringified paths is not sufficient since e.g. for
	 * paths differing only by one index, index 10 comes before index 9
	 *
	 * Revert changes are sorted to the end, since they have no path.
	 * This is no issue since a revert change comes alone usually.
	 */
	return changes.map((change) => processChange(change, document, groupAddedPathMap)).sort(compareChanges);
}

function countGroupAdded(change: GroupAdded, groupAddedPathMap: GroupAddedPathMap): GroupAddedPathMap {
	const repeatableGroupPath = DocumentUtils.getGroupInstancesPath(change.path);
	const pathAsString = DocumentPath.toString(repeatableGroupPath);

	return {
		...groupAddedPathMap,
		[pathAsString]: groupAddedPathMap[pathAsString]
			? {
					...groupAddedPathMap[pathAsString],
					count: groupAddedPathMap[pathAsString].count + 1
				}
			: { count: 1, updated: 0 }
	};
}

function processChange(change: Change, document: object, groupAddedPathMap: GroupAddedPathMap): Change {
	return change.type === "GroupAdded"
		? processGroupAdded(change, document as GroupInstance, groupAddedPathMap)
		: change;
}

/**
 * adapt the path of a GroupAdded change to have the instance path of the
 * actual added group instance instead of the group (index 0) or the copy
 * source group instance (index of the source)
 */
function processGroupAdded(
	change: GroupAdded,
	document: GroupInstance,
	groupAddedPathMap: GroupAddedPathMap
): GroupAdded {
	const repeatableGroupPath = wasGroupCopied(change) ? DocumentUtils.getGroupInstancesPath(change.path) : change.path;

	const pathAsString = DocumentPath.toString(repeatableGroupPath);
	const { count, updated } = groupAddedPathMap[pathAsString];

	const repeatableGroupInstance = DOCUMENT_SERVICE.getAssignedObject(document, repeatableGroupPath);
	assertObjectType(
		repeatableGroupInstance,
		DocumentUtils.isGroupInstances,
		`group not found: ${DocumentPath.toString(change.path)}`
	);

	const updatedChange: GroupAdded = {
		...change,
		path: [
			...change.path.slice(0, -1),
			{
				elementName: change.path.slice(-1)[0].elementName,
				index: repeatableGroupInstance.length - count + updated + KERNEL_OFFSET
			}
		]
	};
	groupAddedPathMap[pathAsString].updated++;

	return updatedChange;
}

function isGroupAddedChange(change: Change): change is GroupAdded {
	return change.type === "GroupAdded";
}

function wasGroupCopied(change: GroupAdded): boolean {
	return change.path.at(-1)?.index !== 0;
}

function compareChanges(a: Change, b: Change) {
	if (
		(a.type !== "Revert" && b.type !== "Revert" && comparePaths(a.path, b.path) < 0) ||
		(a.type !== "Revert" && b.type === "Revert")
	) {
		return -1;
	} else if (
		(a.type !== "Revert" && b.type !== "Revert" && comparePaths(a.path, b.path) > 0) ||
		(a.type === "Revert" && b.type !== "Revert")
	) {
		return 1;
	} else {
		return 0;
	}
}
