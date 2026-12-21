// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import {
	type DocumentModel,
	type EntityInstancePath,
	type FieldInstanceValue,
	type GroupInstance
} from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/index.js";

import { DocumentUtils } from "../../shared/utils.js";

/**
 * @internal
 * @ignore
 */
export namespace DocumentQuery {
	/** @internal */
	export interface Visitor {
		(visit: {
			path: EntityInstancePath;
			element?: GroupInstance | FieldInstanceValue;
			modelElement: DocumentModel.Element;
		}): void;
	}

	/** @internal */
	export interface DescendPredicate {
		(visit: { path: EntityInstancePath; element?: GroupInstance; modelElement: DocumentModel.Group }): boolean;
	}

	/** @internal */
	export function walk(
		start: GroupInstance | null,
		startModel: DocumentModel.Group,
		visitor: Visitor,
		descend?: DescendPredicate
	): void {
		function walkRecursively(
			element: GroupInstance | FieldInstanceValue | undefined,
			path: EntityInstancePath,
			modelElement: DocumentModel.Element
		): void {
			visitor({ path, element, modelElement });
			if (
				modelElement.type === "Group" &&
				(element === undefined || DocumentUtils.isGroupInstance(element)) &&
				// descend into a non-repeatable group even if it is missing in the document
				(modelElement.repeatability === 1 || element !== undefined) &&
				(descend === undefined || descend({ path, element, modelElement }))
			) {
				for (const childModelElement of modelElement.elements) {
					const child =
						element !== undefined && DocumentUtils.isGroupInstance(element)
							? element[childModelElement.name]
							: undefined;
					if (childModelElement.type === "Group" && childModelElement.repeatability === 1) {
						// unique group - with or without data
						walkRecursively(
							child as GroupInstance,
							[...path, { elementName: childModelElement.name, index: 1 }],
							childModelElement
						);
					} else if (childModelElement.type === "Field") {
						// field
						walkRecursively(
							child as GroupInstance,
							[...path, { elementName: childModelElement.name, index: 1 }],
							childModelElement
						);
					} else if (Array.isArray(child)) {
						/**
						 * Repeatable group with existing data in document.
						 *
						 * Note, that this condition needs to be evaluated after the condition, that
						 * checks for type === "Field" (field instance values can be arrays as well).
						 * Otherwise, date ranges would be interpreted as repeatable group instances.
						 */
						for (let index = 0; index < child.length; index++) {
							walkRecursively(
								child[index],
								[...path, { elementName: childModelElement.name, index: index + 1 }],
								childModelElement
							);
						}
					}
				}
			}
		}
		walkRecursively(start, [], startModel);
	}
}
