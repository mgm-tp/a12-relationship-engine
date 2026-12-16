// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

/** @internal */
import { DocumentProcessors } from "./platform/document-processor.js";

interface OptionalModelNameLinkDescriptor extends Relationship.LinkDescriptor {
	entities: (Relationship.LinkEntitySpec & { modelName?: string })[];
}

/** @internal */
function removeModelNameFromEntities(linkDescriptor: OptionalModelNameLinkDescriptor): Relationship.LinkDescriptor {
	return {
		...linkDescriptor,
		entities: linkDescriptor.entities.map(({ modelName, ...rest }) => rest)
	};
}

/** @internal */
export { removeModelNameFromEntities, DocumentProcessors };
