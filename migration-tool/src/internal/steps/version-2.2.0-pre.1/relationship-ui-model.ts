// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Header } from "@com.mgmtp.a12.base/base-model-api";
import type { LocalizedModelText } from "@com.mgmtp.a12.utils/utils-localization";

/**
 * A12 Model for Relationship UI configuration.
 *
 * This model defines the UI configuration for a relationship component,
 * replacing the legacy annotation-based binding configuration.
 *
 * @remarks
 * The model follows standard A12 model structure with `header` and `content`.
 * It should be referenced from a Form Model via `modelReferences`.
 */
export interface RelationshipUiModel {
	readonly header: Header;
	readonly content: RelationshipUiModel.Content;
}

export namespace RelationshipUiModel {
	/**
	 * The content of a relationship UI model, containing the UI configuration
	 * for rendering the relationship component.
	 */
	export interface Content {
		/** Name of the relationship model the UI is displayed for */
		readonly relationshipName: string;

		/** The target side of the relationship */
		readonly targetRole: string;

		/** The UI component configuration for this relationship */
		readonly component: ComponentConfiguration;

		/** Hides the label above the relationship UI, also in the edit dialog of a Table List; screen readers still announce it. */
		readonly labelHidden?: true;

		/**
		 * Configures how to handle add/edit operations on the links.
		 *
		 * When set, linked documents will be opened in a separate activity.
		 */
		readonly modificationConfiguration?: ModificationConfiguration;
	}

	/**
	 * A button element in the UI model, following the same convention
	 * as OverviewModel.ButtonElement / TreeModel.ButtonElement.
	 */
	export interface ButtonElement {
		/** The event name that identifies this button's action (from RelationshipEngineEvents) */
		readonly event: string;
		/** Display label for the button */
		readonly label?: LocalizedModelText;
		/** Description/tooltip text */
		readonly description?: LocalizedModelText;
		/** Icon configuration */
		readonly icon?: ButtonIcon;
		/** Whether this is a destructive action (e.g., delete) */
		readonly destructive?: boolean;
		/** Whether this is a primary action button */
		readonly primary?: boolean;
		/** Whether to hide the label (icon-only display) */
		readonly labelHidden?: boolean;
		/** Confirmation dialog shown before executing the action */
		readonly confirmation?: ButtonConfirmation;
		/** CSS style classes */
		readonly styles?: ReadonlyArray<string>;
		/** Model annotations for extensibility */
		readonly annotations?: ReadonlyArray<Record<string, unknown>>;
	}

	/** Icon configuration for a button element */
	export interface ButtonIcon {
		readonly name: string;
		readonly theme?: "filled" | "outlined" | "rounded" | "custom";
	}

	/** Confirmation dialog shown before executing a button action */
	export interface ButtonConfirmation {
		readonly title?: LocalizedModelText;
		readonly message?: LocalizedModelText;
	}

	/**
	 * Supported component types for relationship UI.
	 */
	export type ComponentType = "DualPaneSelection" | "DropDownSelection" | "TableList";

	/**
	 * Configuration for the UI component within the relationship view.
	 * For DropDownSelection with QueryModel, use DropDownSelectionConfiguration instead.
	 */
	export interface ComponentConfiguration {
		/** Type of the UI component to render */
		readonly componentType: ComponentType;

		/** Overview model for linked items, used by all component types; superseded by selectedItemQueryModel when set. */
		readonly selectedItemsOverviewModel?: string;

		/** Overview model for available items, required for DualPaneSelection and DropDownSelection; superseded by availableItemsQueryModel when set. */
		readonly availableItemsOverviewModel?: string;

		/**
		 * Reference to the form model for editing link additional fields.
		 * Used when the relationship has additional fields on the link.
		 */
		readonly linkFormModel?: string;

		/**
		 * Configuration for the DualPane rendered in the edit dialog; the outer TableList uses its own selectedItemsOverviewModel.
		 * When present, the TableList gets an edit button that opens that dialog.
		 */
		readonly editConfiguration?: EditConfiguration;

		/**
		 * Reference to the query model for fetching available items.
		 * Only applicable when componentType is "DropDownSelection".
		 * This query defines how to fetch available items for selection.
		 */
		readonly availableItemsQueryModel?: string;

		/** Query model for fetching the selected (linked) item; only applicable when componentType is "DropDownSelection", with a context placeholder (e.g., sourceDocRef) replaced at runtime by the actual source document reference. */
		readonly selectedItemQueryModel?: string;

		/**
		 * Element reference for the display label; only applicable when componentType is "DropDownSelection".
		 * Accepts an element ID (e.g., "field_name") or a path (e.g., "entity/field_name"), resolved at runtime against the target document model.
		 */
		readonly elementRef?: string;

		/**
		 * Buttons for this relationship component.
		 * Identified by event name (from RelationshipEngineEvents).
		 */
		readonly buttons?: ReadonlyArray<RelationshipUiModel.ButtonElement>;

		/**
		 * CSS height for the relationship component, passed through directly to the renderer.
		 * Supply any valid CSS length value (e.g. `"60vh"`, `"auto"`, `"200px"`). For a height relative to the screen, use `vh`, e.g. `"50vh"` for half of the screen.
		 */
		readonly height?: string;
	}

	/**
	 * Configuration for the edit dialog when using TableList component.
	 * Defines how the DualPaneSelection edit dialog should be rendered.
	 */
	export interface EditConfiguration {
		/**
		 * Reference to the available items overview model for the edit DualPane.
		 */
		readonly availableItemsOverviewModel: string;

		/**
		 * Reference to the link overview model for the edit DualPane.
		 * This is always generated by the extraction tool as a clone of the parent's selectedItemsOverviewModel.
		 */
		readonly selectedItemsOverviewModel: string;

		/** Title for the edit dialog */
		readonly dialogTitle?: LocalizedModelText;

		/** CSS width for the edit dialog, e.g. "80%" or "900px". */
		readonly dialogWidth?: string;

		/** CSS max-width for the edit dialog, e.g. "1200px". Maps to ModalOverlay.maxWidth. */
		readonly dialogMaxWidth?: string;

		/** CSS max-height for the edit dialog, e.g. "80vh". Applied via style. */
		readonly dialogMaxHeight?: string;

		/** CSS height for the edit-dialog DualPane, passed through as a CSS string; does not affect inline TableList height. */
		readonly height?: string;
	}

	/**
	 * Configuration for add/edit operations in relationship UI components.
	 */
	export interface ModificationConfiguration {
		/**
		 * When true, the created activity descriptor will contain
		 * all properties of the parent activity's descriptor.
		 *
		 * @remarks
		 * May not be used in conjunction with `activityDescriptor`.
		 */
		readonly extendParentActivityDescriptor?: true;

		/**
		 * The activity descriptor for the new activity created
		 * when clicking the add/edit button.
		 *
		 * @remarks
		 * May not be used in conjunction with `extendParentActivityDescriptor`.
		 */
		readonly activityDescriptor?: ActivityDescriptor;
	}

	/**
	 * Activity descriptor for add/edit operations.
	 * Contains additional key/value-pairs to specify what the activity is doing.
	 */
	export interface ActivityDescriptor {
		/**
		 * Underlying type of data in Activity. By default, model is interpreted as the ID of an A12 Document Model.
		 */
		readonly model?: string;

		/**
		 * Specifies the ID of a business object, or in A12 context, a reference to an A12 data document.
		 */
		readonly instance?: string;

		/**
		 * Additional key/value-pairs to specify what the activity is doing.
		 */
		readonly [key: string]: string | undefined;
	}
}
