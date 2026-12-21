// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React, { useContext } from "react";

import { VariantSelection, type VariantSelectionProps } from "@com.mgmtp.a12.client/client-core/heterogeneity";
import { CRUD_RESOURCE_KEYS } from "@com.mgmtp.a12.crud/crud-core";
import { localizableFromLocalizationTreeMap } from "@com.mgmtp.a12.utils/utils-localization/lib/main/index.js";
import { LocalizerContext } from "@com.mgmtp.a12.utils/utils-localization-react/lib/main/index.js";
import {
	Button as ButtonWidget,
	ActionContentbox,
	ContentBoxElements,
	Icon,
	ModalOverlay
} from "@com.mgmtp.a12.widgets/widgets-core";

import { DEFAULT_TRANSLATIONS } from "./localization.js";

interface VariantSelectionModalProps extends VariantSelectionProps {
	onClose(): void;
}

/**
 * Copy of the Crud overview variant selection modal to support heterogeneity
 */
export function VariantSelectionModal(props: VariantSelectionModalProps): React.ReactNode {
	const { localizer } = useContext(LocalizerContext);

	return (
		<ModalOverlay closeOnEsc closeOnOutsideClick onClose={props.onClose}>
			<ActionContentbox
				headingElements={
					<ContentBoxElements.Title
						text={localizer(
							localizableFromLocalizationTreeMap(CRUD_RESOURCE_KEYS.crud.variant.selection.title, DEFAULT_TRANSLATIONS)
						)}
						ariaLevel={1}
					/>
				}
				headingButtons={[
					<ContentBoxElements.HeadingAddon key="cancel">
						<ButtonWidget onClick={props.onClose} icon={<Icon>close</Icon>} invert />
					</ContentBoxElements.HeadingAddon>
				]}>
				<VariantSelection variants={props.variants} onSelect={props.onSelect} />
			</ActionContentbox>
		</ModalOverlay>
	);
}
