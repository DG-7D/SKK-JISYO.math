struct Header {
    u32 header;
    u32 time;
    u32 size;
    u32 autocollect_count;
    u32 function_count;
};

struct AutocollectEntry {
    u16 before_size;
    char16 before[before_size+1];
    u16 after_size;
    char16 after[after_size+1]; 
};

struct FunctionEntry {
    u16 size;
    char16 function[size+1];
};

Header header @ $;
AutocollectEntry entries[header.autocollect_count] @ $;
u16 pad1 @ $;
FunctionEntry nazo[3] @ $;
u48 pad2 @ $;
FunctionEntry functions[header.function_count-3] @ $;
u16 pad3 @ $;