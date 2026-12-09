//! Types du SDK de télémétrie SCS (ETS2 / ATS), décrits en Rust d'après la documentation publique
//! du SDK (licence MIT de SCS Software). Seule la version 64 bits est visée : les jeux ne sont plus
//! qu'en 64 bits. Les tailles sont vérifiées à la compilation (mêmes valeurs que le SDK).
#![allow(non_camel_case_types, dead_code)]

use std::ffi::{c_char, c_void};

pub type scs_result_t = i32;
pub type scs_context_t = *mut c_void;
pub type scs_string_t = *const c_char;

pub const SCS_RESULT_OK: scs_result_t = 0;
pub const SCS_RESULT_UNSUPPORTED: scs_result_t = -1;
pub const SCS_RESULT_INVALID_PARAMETER: scs_result_t = -2;
pub const SCS_RESULT_GENERIC_ERROR: scs_result_t = -7;

/// `SCS_U32_NIL` : attribut ou canal non indexé.
pub const SCS_U32_NIL: u32 = u32::MAX;

/// Versions de l'API de télémétrie acceptées (`SCS_MAKE_VERSION(1, 0)` et `(1, 1)`).
pub const VERSION_1_00: u32 = 0x0001_0000;
pub const VERSION_1_01: u32 = 0x0001_0001;

pub const LOG_MESSAGE: u32 = 0;
pub const LOG_WARNING: u32 = 1;

// Évènements
pub const EVENT_FRAME_END: u32 = 2;
pub const EVENT_PAUSED: u32 = 3;
pub const EVENT_STARTED: u32 = 4;
pub const EVENT_CONFIGURATION: u32 = 5;
pub const EVENT_GAMEPLAY: u32 = 6;

pub const CHANNEL_FLAG_NONE: u32 = 0;

// Types de valeur
pub const TYPE_BOOL: u32 = 1;
pub const TYPE_S32: u32 = 2;
pub const TYPE_U32: u32 = 3;
pub const TYPE_U64: u32 = 4;
pub const TYPE_FLOAT: u32 = 5;
pub const TYPE_DOUBLE: u32 = 6;
pub const TYPE_FVECTOR: u32 = 7;
pub const TYPE_DPLACEMENT: u32 = 11;
pub const TYPE_STRING: u32 = 12;
pub const TYPE_S64: u32 = 13;

#[repr(C)]
#[derive(Clone, Copy)]
pub struct scs_value_fvector_t { pub x: f32, pub y: f32, pub z: f32 }

#[repr(C)]
#[derive(Clone, Copy)]
pub struct scs_value_dvector_t { pub x: f64, pub y: f64, pub z: f64 }

#[repr(C)]
#[derive(Clone, Copy)]
pub struct scs_value_euler_t { pub heading: f32, pub pitch: f32, pub roll: f32 }

#[repr(C)]
#[derive(Clone, Copy)]
pub struct scs_value_dplacement_t { pub position: scs_value_dvector_t, pub orientation: scs_value_euler_t, pub _padding: u32 }

/// Union des valeurs : lue seulement selon `scs_value_t::type_`.
#[repr(C)]
#[derive(Clone, Copy)]
pub union scs_value_union {
    pub bool_: u8,
    pub s32: i32,
    pub u32_: u32,
    pub u64_: u64,
    pub s64: i64,
    pub float: f32,
    pub double: f64,
    pub fvector: scs_value_fvector_t,
    pub dplacement: scs_value_dplacement_t,
    pub string: scs_string_t,
}

#[repr(C)]
#[derive(Clone, Copy)]
pub struct scs_value_t {
    pub type_: u32,
    pub _padding: u32,
    pub value: scs_value_union,
}

#[repr(C)]
#[derive(Clone, Copy)]
pub struct scs_named_value_t {
    pub name: scs_string_t,
    pub index: u32,
    pub _padding: u32,
    pub value: scs_value_t,
}

/// Informations de l'évènement « configuration » (et « gameplay », même forme).
/// `attributes` se termine par un élément dont `name` est nul.
#[repr(C)]
pub struct scs_telemetry_configuration_t {
    pub id: scs_string_t,
    pub attributes: *const scs_named_value_t,
}

pub type scs_log_t = Option<unsafe extern "system" fn(type_: u32, message: scs_string_t)>;
pub type scs_telemetry_event_callback_t = unsafe extern "system" fn(event: u32, event_info: *const c_void, context: scs_context_t);
pub type scs_telemetry_channel_callback_t =
    unsafe extern "system" fn(name: scs_string_t, index: u32, value: *const scs_value_t, context: scs_context_t);
pub type scs_telemetry_register_for_event_t =
    Option<unsafe extern "system" fn(event: u32, callback: scs_telemetry_event_callback_t, context: scs_context_t) -> scs_result_t>;
pub type scs_telemetry_unregister_from_event_t = Option<unsafe extern "system" fn(event: u32) -> scs_result_t>;
pub type scs_telemetry_register_for_channel_t = Option<
    unsafe extern "system" fn(
        name: scs_string_t,
        index: u32,
        type_: u32,
        flags: u32,
        callback: scs_telemetry_channel_callback_t,
        context: scs_context_t,
    ) -> scs_result_t,
>;
pub type scs_telemetry_unregister_from_channel_t = Option<unsafe extern "system" fn(name: scs_string_t, index: u32, type_: u32) -> scs_result_t>;

#[repr(C)]
pub struct scs_sdk_init_params_v100_t {
    pub game_name: scs_string_t,
    pub game_id: scs_string_t,
    pub game_version: u32,
    pub _padding: u32,
    pub log: scs_log_t,
}

/// Paramètres de `scs_telemetry_init` (versions 1.00 et 1.01, même forme).
#[repr(C)]
pub struct scs_telemetry_init_params_v100_t {
    pub common: scs_sdk_init_params_v100_t,
    pub register_for_event: scs_telemetry_register_for_event_t,
    pub unregister_from_event: scs_telemetry_unregister_from_event_t,
    pub register_for_channel: scs_telemetry_register_for_channel_t,
    pub unregister_from_channel: scs_telemetry_unregister_from_channel_t,
}

// Tailles du SDK en 64 bits (`scs_check_size`) : une erreur ici = disposition fausse.
#[cfg(target_pointer_width = "64")]
const _: () = {
    assert!(std::mem::size_of::<scs_value_dplacement_t>() == 40);
    assert!(std::mem::size_of::<scs_value_t>() == 48);
    assert!(std::mem::size_of::<scs_named_value_t>() == 64);
    assert!(std::mem::size_of::<scs_telemetry_configuration_t>() == 16);
    assert!(std::mem::size_of::<scs_sdk_init_params_v100_t>() == 32);
    assert!(std::mem::size_of::<scs_telemetry_init_params_v100_t>() == 64);
};
