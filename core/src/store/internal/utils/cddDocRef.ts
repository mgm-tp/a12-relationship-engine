/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

import type { DocumentModel, GroupInstance, EntityInstancePath } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { DOCUMENT_SERVICE, DOCUMENT_SERVICE_FACTORY } from "./documentService.js";
import { isRelationshipGroup } from "./relationshipGroup.js";

/**
 * Returns the value of the `t_docRef` field as referenced by the `documentPath` in the CDD `document`.
 *
 * @internal
 */
export function getDocRefByCddPath(
	documentPath: EntityInstancePath,
	document: GroupInstance,
	documentModel: DocumentModel
): string | undefined {
	const [, docRefOpt] = getNearestDocRef(documentPath, document, documentModel);

	return docRefOpt;
}

/**
 * Exported only to serve the legacy `docRefResolver.ts` shim during the overlap window; removed once
 * `src/internal/**` is deleted.
 *
 * @internal
 */
export function getNearestDocRef(
	documentPath: EntityInstancePath,
	document: GroupInstance,
	documentModel: DocumentModel
): [EntityInstancePath, string | undefined] {
	const docRefOpt = getDocRef(documentPath, document);

	if (docRefOpt !== undefined || documentPath.length === 0) {
		return [documentPath, docRefOpt];
	} else {
		// Only go to parent if the current element is NOT a relationship-representing group!
		const elementOpt = findModelElementByPath(documentModel, documentPath);

		if (elementOpt === undefined || (elementOpt.type === "Group" && isRelationshipGroup(elementOpt))) {
			return [documentPath, undefined];
		} else {
			const parentDocumentPath = documentPath.slice(0, documentPath.length - 1);

			return getNearestDocRef(parentDocumentPath, document, documentModel);
		}
	}
}

const T_DOC_REF = "t_docRef";

function isGroupInstance(value: unknown): value is GroupInstance {
	return typeof value === "object" && value !== null;
}

function findModelElementByPath(model: DocumentModel, path: EntityInstancePath): DocumentModel.Element | undefined {
	if (path.length === 0) {
		return model.content.modelRoot;
	}

	return DOCUMENT_SERVICE_FACTORY.getDocumentModelSearchService(model).getByPath(path);
}

function getDocRef(path: EntityInstancePath, document: GroupInstance): string | undefined {
	const obj = DOCUMENT_SERVICE.getAssignedObject(document, path);
	const value = isGroupInstance(obj) ? obj[T_DOC_REF] : undefined;

	return typeof value === "string" ? value : undefined;
}
